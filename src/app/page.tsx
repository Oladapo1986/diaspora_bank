import Link from 'next/link'
import { ArrowRight, Shield, Zap, Globe } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100">
      {/* Navbar */}
      <nav className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold text-indigo-600">
            DiasporaBank
          </div>
          <div className="flex gap-4">
            <Link href="/sign-in">
              <button className="btn btn-ghost">Sign In</button>
            </Link>
            <Link href="/sign-up">
              <button className="btn btn-primary">Get Started</button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="container mx-auto px-6 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Send Money Home,
            <span className="text-indigo-600"> The Smart Way</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Low fees, transparent FX rates, and instant transfers to Nigeria.
            Built for Africans living abroad.
          </p>
          <Link href="/sign-up">
            <button className="btn btn-primary btn-lg gap-2">
              Open Free Account
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="card bg-white shadow-lg">
            <div className="card-body items-center text-center">
              <Shield className="w-12 h-12 text-indigo-600 mb-4" />
              <h3 className="card-title">Secure & Compliant</h3>
              <p>Bank-grade security with full KYC compliance</p>
            </div>
          </div>

          <div className="card bg-white shadow-lg">
            <div className="card-body items-center text-center">
              <Zap className="w-12 h-12 text-indigo-600 mb-4" />
              <h3 className="card-title">Instant Transfers</h3>
              <p>Money arrives in seconds, not days</p>
            </div>
          </div>

          <div className="card bg-white shadow-lg">
            <div className="card-body items-center text-center">
              <Globe className="w-12 h-12 text-indigo-600 mb-4" />
              <h3 className="card-title">Multi-Currency</h3>
              <p>Hold and send 7 different currencies</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}