"use client"
import Link from "next/link"
import type React from "react"
import { motion } from "framer-motion"
import {
  Wallet,
  Activity,
  Network,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  BarChart3,
  Search,
  Radar,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Header } from "@/components/header"

export default function SolanaWalletVisualizationLandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-black text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(20,241,149,0.14),transparent_30%),radial-gradient(circle_at_80%_20%,rgba(153,69,255,0.18),transparent_28%),radial-gradient(circle_at_20%_80%,rgba(0,194,255,0.12),transparent_25%)]" />

      <AnimatedGridBackground />
      <FloatingOrbs />

      <main className="relative z-10">
        <Header />

        <div className="pt-16">
          <HeroSection />
          <StatsStrip />
          <FeatureSection />
          <VisualizationShowcase />
          <HowItWorksSection />
          <CallToActionSection />
        </div>
      </main>
    </div>
  )
}

function HeroSection() {
  return (
    <section className="relative px-6 pb-20 pt-10 md:px-10 lg:px-16 lg:pb-28 lg:pt-14">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 backdrop-blur"
          >
            <Sparkles className="h-4 w-4 text-emerald-400" />
            Solana wallet intelligence, made visual
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="max-w-3xl text-5xl font-semibold leading-tight tracking-tight md:text-6xl lg:text-7xl"
          >
            See the
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
              {" "}
              flow of every wallet{" "}
            </span>
            on Solana.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-6 max-w-2xl text-lg leading-8 text-white/70 md:text-xl"
          >
            Explore balances, counterparties, transaction clusters, and suspicious
            movement through an interactive network experience designed for
            researchers, analysts, and builders.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-8 flex flex-col gap-4 sm:flex-row"
          >
            <Link href="/">

            <Button className="h-12 rounded-2xl px-6 text-base">
                
              Launch Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            </Link>
            <Button
              variant="outline"
              className="h-12 rounded-2xl border-white/15 bg-white/5 px-6 text-base text-white hover:bg-white/10"
            >
              View Demo Graph
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-10 flex flex-wrap items-center gap-6 text-sm text-white/60"
          >
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Live wallet graphing
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              Counterparty mapping
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-violet-400" />
              Risk pattern highlighting
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2 }}
          className="relative"
        >
          <div className="absolute -inset-10 rounded-full bg-violet-500/20 blur-3xl" />
          <Card className="relative overflow-hidden rounded-[28px] border border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl">
            <CardContent className="p-0">
              <div className="border-b border-white/10 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/50">Tracked Wallet</p>
                    <h3 className="mt-1 font-mono text-sm text-white md:text-base">
                      9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb...
                    </h3>
                  </div>
                  <div className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                    Active
                  </div>
                </div>
              </div>

              <div className="grid gap-0 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="relative h-[420px] overflow-hidden border-b border-white/10 lg:border-b-0 lg:border-r">
                  <AnimatedGraphMock />
                </div>
                <div className="space-y-4 p-5">
                  <InfoCard title="Balance" value="384.29 SOL" icon={Wallet} />
                  <InfoCard
                    title="Recent Transfers"
                    value="1,294"
                    icon={Activity}
                  />
                  <InfoCard
                    title="Connected Wallets"
                    value="87"
                    icon={Network}
                  />
                  <InfoCard
                    title="Risk Signal"
                    value="Low–Moderate"
                    icon={ShieldCheck}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  )
}

function StatsStrip() {
  const stats = [
    { label: "Wallets analyzed", value: "125K+" },
    { label: "Transactions mapped", value: "8.9M" },
    { label: "Graph relationships", value: "21M+" },
    { label: "Time to inspect", value: "< 3 sec" },
  ]

  return (
    <section className="px-6 py-6 md:px-10 lg:px-16">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: index * 0.08 }}
            className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur"
          >
            <div className="text-2xl font-semibold md:text-3xl">{item.value}</div>
            <div className="mt-2 text-sm text-white/60">{item.label}</div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function FeatureSection() {
  const features = [
    {
      title: "Interactive wallet graph",
      description:
        "Watch addresses expand into a living network of transfers, clusters, and behavioral patterns.",
      icon: Radar,
    },
    {
      title: "Counterparty discovery",
      description:
        "Trace who a wallet interacts with most and identify repeating paths across ecosystems and exchanges.",
      icon: Search,
    },
    {
      title: "Balance-driven node sizing",
      description:
        "Surface high-value wallets visually by scaling nodes according to SOL holdings or computed influence.",
      icon: BarChart3,
    },
  ]

  return (
    <section className="px-6 py-24 md:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl"
        >
          <p className="text-sm uppercase tracking-[0.3em] text-emerald-300/80">
            Features
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
            Built to make on-chain behavior understandable at a glance.
          </h2>
          <p className="mt-5 text-lg leading-8 text-white/65">
            From quick wallet lookup to advanced visual exploration, the experience
            is designed to turn noisy blockchain data into useful insight.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card className="h-full rounded-[28px] border border-white/10 bg-white/5 backdrop-blur-xl transition-transform duration-300 hover:-translate-y-1">
                  <CardContent className="p-6">
                    <div className="inline-flex rounded-2xl border border-white/10 bg-white/5 p-3">
                      <Icon className="h-6 w-6 text-emerald-300" />
                    </div>
                    <h3 className="mt-6 text-xl font-semibold">{feature.title}</h3>
                    <p className="mt-3 leading-7 text-white/65">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function VisualizationShowcase() {
  return (
    <section className="px-6 py-6 md:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <Card className="overflow-hidden rounded-[32px] border border-white/10 bg-white/5 backdrop-blur-xl">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            <div className="p-8 md:p-10">
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">
                Visualization Engine
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
                Follow transactions like constellations in motion.
              </h2>
              <p className="mt-5 max-w-xl text-lg leading-8 text-white/65">
                Animate flows between wallets, inspect entity clusters, and zoom
                into the relationships that actually matter.
              </p>

              <div className="mt-8 space-y-4 text-white/70">
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  Animated transfer lines between active addresses
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  Node emphasis based on SOL balance or custom score
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  Expandable side panels for wallet metadata and signatures
                </div>
              </div>
            </div>

            <div className="relative min-h-[380px] border-t border-white/10 lg:border-l lg:border-t-0">
              <GraphPulsePanel />
            </div>
          </div>
        </Card>
      </div>
    </section>
  )
}

function HowItWorksSection() {
  const steps = [
    "Paste a wallet address or load a tracked entity.",
    "Fetch balances, recent signatures, and counterparties.",
    "Render the network with interactive node sizing and motion.",
    "Inspect clusters, flows, and anomalies with confidence.",
  ]

  return (
    <section className="px-6 py-24 md:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-violet-300/80">
              Workflow
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-5xl">
              From raw address to visual story.
            </h2>
          </div>

          <div className="grid gap-5">
            {steps.map((step, index) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-violet-500 text-sm font-semibold text-black">
                  {index + 1}
                </div>
                <p className="pt-1 text-base leading-7 text-white/75">{step}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function CallToActionSection() {
  return (
    <section className="px-6 pb-24 pt-6 md:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="rounded-[32px] border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-8 text-center backdrop-blur-xl md:p-12"
        >
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">
            Turn Solana wallet data into something people can actually understand.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-white/65">
            Built for demos, analytics dashboards, security research, and
            next-generation on-chain intelligence tools.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
            <Button className="h-12 rounded-2xl px-6 text-base">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-12 rounded-2xl border-white/15 bg-white/5 px-6 text-base text-white hover:bg-white/10"
            >
              Contact Team
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function InfoCard({
  title,
  value,
  icon: Icon,
}: {
  title: string
  value: string
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className="flex items-center gap-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-2">
          <Icon className="h-4 w-4 text-cyan-300" />
        </div>
        <div>
          <p className="text-sm text-white/50">{title}</p>
          <p className="text-lg font-semibold">{value}</p>
        </div>
      </div>
    </div>
  )
}

function AnimatedGridBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 opacity-30">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(circle_at_center,black,transparent_78%)]" />
    </div>
  )
}

function FloatingOrbs() {
  const orbClasses = [
    "left-[8%] top-[12%] h-36 w-36",
    "right-[10%] top-[22%] h-28 w-28",
    "left-[18%] bottom-[18%] h-24 w-24",
    "right-[20%] bottom-[12%] h-40 w-40",
  ]

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {orbClasses.map((className, index) => (
        <motion.div
          key={index}
          className={`absolute rounded-full bg-white/10 blur-3xl ${className}`}
          animate={{ y: [0, -20, 0], x: [0, 10, 0], scale: [1, 1.08, 1] }}
          transition={{
            duration: 8 + index,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  )
}

function AnimatedGraphMock() {
  const nodes = [
    { left: "18%", top: "24%", size: 18 },
    { left: "34%", top: "42%", size: 38 },
    { left: "57%", top: "28%", size: 22 },
    { left: "72%", top: "56%", size: 52 },
    { left: "22%", top: "68%", size: 28 },
    { left: "48%", top: "72%", size: 16 },
    { left: "80%", top: "24%", size: 20 },
  ]

  const lines = [
    { x1: 18, y1: 24, x2: 34, y2: 42 },
    { x1: 34, y1: 42, x2: 57, y2: 28 },
    { x1: 57, y1: 28, x2: 72, y2: 56 },
    { x1: 34, y1: 42, x2: 22, y2: 68 },
    { x1: 22, y1: 68, x2: 48, y2: 72 },
    { x1: 57, y1: 28, x2: 80, y2: 24 },
  ]

  return (
    <div className="relative h-full w-full bg-[radial-gradient(circle_at_center,rgba(17,24,39,0.8),rgba(3,7,18,0.95))]">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {lines.map((line, index) => (
          <motion.line
            key={index}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.4"
            initial={{ pathLength: 0, opacity: 0.2 }}
            animate={{ pathLength: 1, opacity: [0.2, 0.8, 0.2] }}
            transition={{ duration: 3, delay: index * 0.2, repeat: Infinity }}
          />
        ))}
      </svg>

      {nodes.map((node, index) => (
        <motion.div
          key={index}
          className="absolute rounded-full border border-white/30 bg-gradient-to-br from-emerald-300 via-cyan-300 to-violet-400 shadow-[0_0_35px_rgba(80,255,220,0.25)]"
          style={{
            left: node.left,
            top: node.top,
            width: node.size,
            height: node.size,
          }}
          animate={{ scale: [1, 1.15, 1], opacity: [0.85, 1, 0.85] }}
          transition={{
            duration: 2.5 + index * 0.3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}

      <motion.div
        className="absolute left-[34%] top-[42%] h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/20"
        animate={{ scale: [1, 1.4, 1], opacity: [0.35, 0, 0.35] }}
        transition={{ duration: 2.8, repeat: Infinity }}
      />
      <motion.div
        className="absolute left-[72%] top-[56%] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-300/20"
        animate={{ scale: [1, 1.45, 1], opacity: [0.35, 0, 0.35] }}
        transition={{ duration: 3.2, repeat: Infinity, delay: 0.6 }}
      />
    </div>
  )
}

function GraphPulsePanel() {
  return (
    <div className="relative flex h-full min-h-[380px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,rgba(0,194,255,0.08),transparent_30%),radial-gradient(circle_at_65%_35%,rgba(153,69,255,0.16),transparent_35%),rgba(2,6,23,0.9)]">
      <motion.div
        className="absolute h-72 w-72 rounded-full border border-white/10"
        animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.15, 0.5] }}
        transition={{ duration: 4, repeat: Infinity }}
      />
      <motion.div
        className="absolute h-52 w-52 rounded-full border border-cyan-300/20"
        animate={{ scale: [1, 1.35, 1], opacity: [0.45, 0.08, 0.45] }}
        transition={{ duration: 3.4, repeat: Infinity, delay: 0.4 }}
      />
      <motion.div
        className="absolute h-36 w-36 rounded-full border border-violet-300/30"
        animate={{ scale: [1, 1.22, 1], opacity: [0.55, 0.12, 0.55] }}
        transition={{ duration: 2.8, repeat: Infinity, delay: 0.2 }}
      />

      <div className="relative z-10 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-white/5 backdrop-blur">
          <Network className="h-9 w-9 text-emerald-300" />
        </div>
        <h3 className="mt-6 text-2xl font-semibold">Dynamic Network View</h3>
        <p className="mx-auto mt-3 max-w-sm text-white/65">
          Animated edges, pulsing clusters, and wallet nodes that scale visually
          with value and activity.
        </p>
      </div>
    </div>
  )
}