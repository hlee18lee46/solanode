import os
import json
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import snowflake.connector
from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives import serialization

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_private_key_bytes() -> bytes:
    key_path = os.environ["SNOWFLAKE_PRIVATE_KEY_PATH"]
    passphrase = os.environ["SNOWFLAKE_PRIVATE_KEY_PASSPHRASE"].encode()

    with open(key_path, "rb") as key_file:
        p_key = serialization.load_pem_private_key(
            key_file.read(),
            password=passphrase,
            backend=default_backend(),
        )

    return p_key.private_bytes(
        encoding=serialization.Encoding.DER,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )


def get_snowflake_connection():
    return snowflake.connector.connect(
        account=os.environ["SNOWFLAKE_ACCOUNT"],
        user=os.environ["SNOWFLAKE_USER"],
        private_key=get_private_key_bytes(),
        role=os.environ.get("SNOWFLAKE_ROLE"),
        warehouse=os.environ["SNOWFLAKE_WAREHOUSE"],
        database=os.environ["SNOWFLAKE_DATABASE"],
        schema=os.environ["SNOWFLAKE_SCHEMA"],
    )


@app.get("/ai/insight")
def get_ai_insight(
    wallet_address: str = Query(..., description="Wallet address to analyze"),
    model_name: str = Query(
        "openai-gpt-5-mini",
        description="Snowflake Cortex model name",
    ),
):
    debug_sql = """
    SELECT
      WALLET_ADDRESS,
      DEVICE_ID,
      FETCHED_AT,
      BALANCE_SOL,
      GRAPH_NODE_COUNT,
      GRAPH_LINK_COUNT
    FROM MY_DB.PUBLIC.OPS_METRICS
    WHERE WALLET_ADDRESS = %s
    ORDER BY FETCHED_AT DESC
    LIMIT 10
    """

    sql = """
    WITH latest_wallet_summary AS (
      SELECT
        WALLET_ADDRESS,
        BALANCE_SOL,
        FETCHED_AT,
        GRAPH_NODE_COUNT,
        GRAPH_LINK_COUNT,
        WALLET_DATA
      FROM MY_DB.PUBLIC.OPS_METRICS
      WHERE WALLET_ADDRESS = %s
        AND DEVICE_ID = 'SUMMARY'
        AND WALLET_DATA IS NOT NULL
      ORDER BY FETCHED_AT DESC
      LIMIT 1
    ),
    prompt_data AS (
      SELECT OBJECT_CONSTRUCT(
        'wallet_address', WALLET_ADDRESS,
        'balance_sol', BALANCE_SOL,
        'fetched_at', FETCHED_AT,
        'graph_node_count', GRAPH_NODE_COUNT,
        'graph_link_count', GRAPH_LINK_COUNT,
        'wallet_data', WALLET_DATA
      ) AS metrics
      FROM latest_wallet_summary
    )
    SELECT AI_COMPLETE(
      model => %s,
      prompt => CONCAT(
        'You are a blockchain risk analyst and data assistant. ',
        'Analyze the wallet metrics below for a dashboard card. ',
        'Focus on suspicious graph behavior, unusual connectivity, balance concentration, and practical next actions. ',
        'Return JSON with keys: summary, risk_level, anomalies, likely_causes, recommended_actions, confidence. ',
        'Data: ',
        TO_JSON(metrics)
      ),
      response_format => {
        'type': 'json',
        'schema': {
          'type': 'object',
          'additionalProperties': false,
          'properties': {
            'summary': {'type': 'string'},
            'risk_level': {'type': 'string'},
            'anomalies': {
              'type': 'array',
              'items': {'type': 'string'}
            },
            'likely_causes': {
              'type': 'array',
              'items': {'type': 'string'}
            },
            'recommended_actions': {
              'type': 'array',
              'items': {'type': 'string'}
            },
            'confidence': {'type': 'number'}
          },
          'required': [
            'summary',
            'risk_level',
            'anomalies',
            'likely_causes',
            'recommended_actions',
            'confidence'
          ]
        }
      },
      show_details => false,
      return_error_details => true
    ) AS insight_result
    FROM prompt_data
    """

    conn = None
    cur = None

    try:
        conn = get_snowflake_connection()
        cur = conn.cursor()

        cur.execute("USE WAREHOUSE " + os.environ["SNOWFLAKE_WAREHOUSE"])
        cur.execute("USE DATABASE " + os.environ["SNOWFLAKE_DATABASE"])
        cur.execute("USE SCHEMA " + os.environ["SNOWFLAKE_SCHEMA"])

        cur.execute(debug_sql, (wallet_address,))
        debug_rows = cur.fetchall()
        print("DEBUG ROWS:", debug_rows)

        cur.execute(sql, (wallet_address, model_name))
        row = cur.fetchone()
        print("AI ROW:", row)

        if not debug_rows:
            raise HTTPException(
                status_code=404,
                detail="No wallet rows found for that wallet"
            )

        if not row or not row[0]:
            raise HTTPException(
                status_code=500,
                detail="AI_COMPLETE returned no result"
            )

        result_obj = row[0]
        if isinstance(result_obj, str):
            result_obj = json.loads(result_obj)

        if isinstance(result_obj, dict):
            error_message = result_obj.get("error")
            value_payload = result_obj.get("value")
        else:
            error_message = None
            value_payload = result_obj

        if error_message:
            raise HTTPException(
                status_code=500,
                detail=f"Snowflake AI error: {error_message}"
            )

        if value_payload is None:
            raise HTTPException(
                status_code=500,
                detail="Snowflake AI returned null value without an explicit error"
            )

        if isinstance(value_payload, str):
            insight = json.loads(value_payload)
        else:
            insight = value_payload
        # ✅ SAVE TO MONGO SERVICE (8010)
        import requests

        try:
            requests.post(
                "http://localhost:8010/ai/save",
                json={
                    "walletAddress": wallet_address,
                    "modelName": model_name,
                    "insight": insight,
                    "fetchedAt": str(debug_rows[0][2]) if debug_rows else None
                },
                timeout=2
            )
        except Exception as e:
            print("Mongo save failed:", e)
        return {
            "wallet_address": wallet_address,
            "debug_rows": [
                {
                    "wallet_address": r[0],
                    "device_id": r[1],
                    "fetched_at": str(r[2]) if r[2] is not None else None,
                    "balance_sol": float(r[3]) if r[3] is not None else None,
                    "graph_node_count": int(r[4]) if r[4] is not None else None,
                    "graph_link_count": int(r[5]) if r[5] is not None else None,
                }
                for r in debug_rows
            ],
            "insight": insight,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI insight failed: {str(e)}")
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)