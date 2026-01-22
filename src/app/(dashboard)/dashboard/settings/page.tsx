'use client'

import { useUser } from '@clerk/nextjs'
import { Shield, User, Bell, CreditCard } from 'lucide-react'

export default function SettingsPage() {
  const { user } = useUser()

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">
          Manage your account settings and preferences
        </p>
      </div>

      {/* Profile Section */}
      <div className="card bg-white">
        <div className="card-body">
          <div className="flex items-center gap-3 mb-4">
            <User className="w-5 h-5 text-indigo-600" />
            <h2 className="card-title">Profile Information</h2>
          </div>

          <div className="space-y-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Full Name</span>
              </label>
              <input
                type="text"
                className="input input-bordered"
                value={`${user?.firstName || ''} ${user?.lastName || ''}`}
                disabled
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Email</span>
              </label>
              <input
                type="email"
                className="input input-bordered"
                value={user?.emailAddresses[0]?.emailAddress || ''}
                disabled
              />
            </div>

            <button className="btn btn-primary">
              Update Profile
            </button>
          </div>
        </div>
      </div>

      {/* Security Section */}
      <div className="card bg-white">
        <div className="card-body">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-5 h-5 text-indigo-600" />
            <h2 className="card-title">Security</h2>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">Two-Factor Authentication</h3>
              <p className="text-sm text-gray-600 mb-3">
                Add an extra layer of security to your account
              </p>
              <button className="btn btn-outline btn-sm">
                Enable 2FA
              </button>
            </div>

            <div className="divider"></div>

            <div>
              <h3 className="font-medium mb-2">Password</h3>
              <p className="text-sm text-gray-600 mb-3">
                Change your password regularly to keep your account secure
              </p>
              <button className="btn btn-outline btn-sm">
                Change Password
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KYC Verification */}
      <div className="card bg-white">
        <div className="card-body">
          <div className="flex items-center gap-3 mb-4">
            <CreditCard className="w-5 h-5 text-indigo-600" />
            <h2 className="card-title">KYC Verification</h2>
          </div>

          <div className="space-y-4">
            <div className="alert alert-warning">
              <Shield className="w-5 h-5" />
              <div>
                <h3 className="font-medium">Verification Status: Pending</h3>
                <p className="text-sm">
                  Complete your KYC verification to increase your transaction limits
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Current Limits:</p>
              <ul className="text-sm text-gray-600 space-y-1 ml-4">
                <li>• Daily: $100 USD</li>
                <li>• Monthly: $500 USD</li>
              </ul>
            </div>

            <button className="btn btn-primary">
              Start Verification
            </button>
          </div>
        </div>
      </div>

      {/* Notifications Preferences */}
      <div className="card bg-white">
        <div className="card-body">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="w-5 h-5 text-indigo-600" />
            <h2 className="card-title">Notification Preferences</h2>
          </div>

          <div className="space-y-3">
            <div className="form-control">
              <label className="label cursor-pointer justify-start gap-3">
                <input type="checkbox" className="checkbox checkbox-primary" defaultChecked />
                <span className="label-text">Email notifications</span>
              </label>
            </div>

            <div className="form-control">
              <label className="label cursor-pointer justify-start gap-3">
                <input type="checkbox" className="checkbox checkbox-primary" defaultChecked />
                <span className="label-text">Transaction alerts</span>
              </label>
            </div>

            <div className="form-control">
              <label className="label cursor-pointer justify-start gap-3">
                <input type="checkbox" className="checkbox checkbox-primary" />
                <span className="label-text">Marketing updates</span>
              </label>
            </div>

            <button className="btn btn-primary mt-4">
              Save Preferences
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}