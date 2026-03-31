// app/page.tsx
import Link from 'next/link'
import { ArrowRight, Shield, Zap, Globe, type LucideIcon } from 'lucide-react'
import { BRAND } from '@/config/brand'

interface Feature {
  icon:        LucideIcon
  title:       string
  description: string
}

const FEATURES: Feature[] = [
  {
    icon:        Shield,
    title:       'Secure & Compliant',
    description: 'Bank-grade security with full KYC compliance',
  },
  {
    icon:        Zap,
    title:       'Instant Transfers',
    description: 'Money arrives in seconds, not days',
  },
  {
    icon:        Globe,
    title:       'Multi-Currency',
    description: 'Hold and send 7 different currencies',
  },
]

function FeatureCard({ icon: Icon, title, description }: Feature) {
  return (
    <div className="card bg-white shadow-lg">
      <div className="card-body items-center text-center">
        <Icon className="w-12 h-12 text-indigo-600 mb-4" aria-hidden="true" />
        <h3 className="card-title">{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <nav className="container mx-auto px-6 py-4" aria-label="Main navigation">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-indigo-600" aria-label={BRAND.name}>
            {BRAND.name}
          </span>
          <div className="flex gap-4">
            <Link href="/sign-in" className="btn btn-ghost">
              Sign In
            </Link>
            <Link href="/sign-up" className="btn btn-primary">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      <section
        className="container mx-auto px-6 py-20"
        aria-label="Hero"
      >
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            {BRAND.tagline},
            <span className="text-indigo-600"> The Smart Way</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            {BRAND.description}
          </p>
          <Link href="/sign-up" className="btn btn-primary btn-lg gap-2">
            Open Free Account
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>

        <div
          className="grid md:grid-cols-3 gap-8 mt-20"
          aria-label="Features"
        >
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
      </section>
    </div>
  )
}