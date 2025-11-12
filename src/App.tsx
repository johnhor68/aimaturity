import React, { useState, useEffect } from 'react'
import { Eye, EyeOff, Lock, Mail, ArrowRight, Shield, User, UserPlus, Loader2 } from 'lucide-react'
import { GoogleLogin, CredentialResponse } from '@react-oauth/google'
import { supabase, UserProfile } from './lib/supabase'

type Role = 'admin' | 'user'
type AuthMode = 'signin' | 'signup'

interface UserData {
  email: string
  name: string
  picture?: string
  role: Role
}

function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('signin')
  const [selectedRole, setSelectedRole] = useState<Role>('user')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(false)
  const [initializing, setInitializing] = useState(true)

  // Check for existing session on mount
  useEffect(() => {
    checkSession()
  }, [])

  const checkSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session?.user) {
        // Fetch user profile
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()

        if (profile) {
          setUserData({
            email: profile.email,
            name: profile.name,
            role: profile.role,
            picture: profile.picture
          })
          setIsAuthenticated(true)
        }
      }
    } catch (error) {
      console.error('Session check error:', error)
    } finally {
      setInitializing(false)
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!name || !email || !password || !confirmPassword) {
      alert('Please fill in all fields')
      return
    }

    if (password.length < 6) {
      alert('Password must be at least 6 characters')
      return
    }

    if (password !== confirmPassword) {
      alert('Passwords do not match')
      return
    }

    setLoading(true)

    try {
      // Sign up with Supabase Auth
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            role: selectedRole
          }
        }
      })

      if (signUpError) throw signUpError

      if (authData.user) {
        // Create user profile
        const { error: profileError } = await supabase
          .from('user_profiles')
          .insert({
            id: authData.user.id,
            email,
            name,
            role: selectedRole
          })

        if (profileError) throw profileError

        // Auto sign in after successful registration
        setUserData({
          email,
          name,
          role: selectedRole
        })
        setIsAuthenticated(true)

        // Clear form
        setEmail('')
        setPassword('')
        setConfirmPassword('')
        setName('')

        alert('Account created successfully!')
      }
    } catch (error: any) {
      console.error('Sign up error:', error)
      alert(error.message || 'Failed to create account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Basic validation
    if (!email || !password) {
      alert('Please enter both email and password')
      return
    }

    if (password.length < 6) {
      alert('Password must be at least 6 characters')
      return
    }

    setLoading(true)

    try {
      // Sign in with Supabase Auth
      const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (signInError) throw signInError

      if (authData.user) {
        // Fetch user profile
        const { data: profile, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single()

        if (profileError) throw profileError

        console.log('Sign in successful:', { role: profile.role, email: profile.email })
        
        setUserData({
          email: profile.email,
          name: profile.name,
          role: profile.role,
          picture: profile.picture
        })
        setIsAuthenticated(true)

        // Clear form
        setEmail('')
        setPassword('')
      }
    } catch (error: any) {
      console.error('Sign in error:', error)
      alert(error.message || 'Failed to sign in. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    console.log('Google Sign-In Success:', credentialResponse)
    
    setLoading(true)

    try {
      if (credentialResponse.credential) {
        // Decode JWT token to get user info
        const base64Url = credentialResponse.credential.split('.')[1]
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split('')
            .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        )
        
        const payload = JSON.parse(jsonPayload)

        // Sign in with Google using Supabase
        const { data: authData, error: authError } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: credentialResponse.credential,
        })

        if (authError) throw authError

        if (authData.user) {
          // Check if profile exists
          const { data: existingProfile } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('id', authData.user.id)
            .single()

          if (!existingProfile && authMode === 'signup') {
            // Create new profile for Google user
            const { error: profileError } = await supabase
              .from('user_profiles')
              .insert({
                id: authData.user.id,
                email: payload.email,
                name: payload.name,
                role: selectedRole,
                picture: payload.picture
              })

            if (profileError) throw profileError

            setUserData({
              email: payload.email,
              name: payload.name,
              picture: payload.picture,
              role: selectedRole
            })
          } else if (existingProfile) {
            setUserData({
              email: existingProfile.email,
              name: existingProfile.name,
              picture: existingProfile.picture,
              role: existingProfile.role
            })
          }

          setIsAuthenticated(true)
        }
      }
    } catch (error: any) {
      console.error('Google sign-in error:', error)
      alert(error.message || 'Failed to process Google sign-in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleError = () => {
    console.error('Google Sign-In Failed')
    alert('Google Sign-In failed. Please use email/password or check your Google OAuth setup.')
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      setIsAuthenticated(false)
      setUserData(null)
      setEmail('')
      setPassword('')
      setConfirmPassword('')
      setName('')
      setRememberMe(false)
      setAuthMode('signin')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  const switchAuthMode = () => {
    setAuthMode(authMode === 'signin' ? 'signup' : 'signin')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setName('')
  }

  const isGoogleConfigured = import.meta.env.VITE_GOOGLE_CLIENT_ID && 
    import.meta.env.VITE_GOOGLE_CLIENT_ID !== 'your_actual_google_client_id_here.apps.googleusercontent.com'

  const isSupabaseConfigured = import.meta.env.VITE_SUPABASE_URL && 
    import.meta.env.VITE_SUPABASE_ANON_KEY &&
    import.meta.env.VITE_SUPABASE_URL !== 'your_supabase_project_url'

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#00F0FF] font-mono flex items-center justify-center">
        <div className="bg-white border-4 border-black p-8 shadow-[12px_12px_0_black]">
          <Loader2 className="animate-spin mx-auto mb-4" size={48} />
          <p className="text-black font-bold uppercase">Loading...</p>
        </div>
      </div>
    )
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-[#00F0FF] font-mono flex items-center justify-center p-4">
        <div className="max-w-2xl bg-white border-4 border-black p-8 shadow-[12px_12px_0_black]">
          <h1 className="text-4xl font-bold text-black mb-4 uppercase">⚠️ Supabase Not Configured</h1>
          <div className="bg-[#FF005C] border-4 border-black p-6 mb-6">
            <p className="text-white font-bold mb-4">To use this application, you need to:</p>
            <ol className="text-white space-y-2 list-decimal list-inside">
              <li>Create a Supabase project at <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="underline">supabase.com</a></li>
              <li>Copy your project URL and anon key</li>
              <li>Add them to your <code className="bg-black px-2 py-1">.env</code> file</li>
              <li>Run the migration file to create the database schema</li>
              <li>Restart the dev server</li>
            </ol>
          </div>
          <div className="bg-black text-white p-4 font-mono text-sm">
            <p className="mb-2"># .env file:</p>
            <p>VITE_SUPABASE_URL=your_supabase_project_url</p>
            <p>VITE_SUPABASE_ANON_KEY=your_supabase_anon_key</p>
          </div>
        </div>
      </div>
    )
  }

  if (isAuthenticated && userData) {
    return (
      <div className="min-h-screen bg-[#00F0FF] font-mono flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-10 left-10 w-32 h-32 bg-[#FF005C] border-4 border-black transform -rotate-12"></div>
        <div className="absolute bottom-20 right-20 w-40 h-40 bg-[#FFFFFF] border-4 border-black transform rotate-6"></div>
        
        <div className="w-full max-w-2xl relative z-10">
          <div className="bg-white border-4 border-black p-8 shadow-[12px_12px_0_black] transform -rotate-1">
            <div className="flex items-center gap-4 mb-6">
              {userData.picture ? (
                <img 
                  src={userData.picture} 
                  alt={userData.name}
                  className="w-16 h-16 border-4 border-black"
                />
              ) : userData.role === 'admin' ? (
                <Shield className="text-[#FF005C]" size={48} />
              ) : (
                <User className="text-[#00F0FF]" size={48} />
              )}
              <div>
                <h1 className="text-4xl font-bold text-black uppercase">
                  {userData.role === 'admin' ? 'Admin Dashboard' : 'User Dashboard'}
                </h1>
                <p className="text-lg text-black/70 mt-1">Welcome, {userData.name}</p>
                <p className="text-sm text-black/50">{userData.email}</p>
              </div>
            </div>

            <div className="border-4 border-black p-6 bg-[#00F0FF] mb-6 transform rotate-1">
              <h2 className="text-2xl font-bold text-black uppercase mb-4">Access Level</h2>
              <div className="space-y-3">
                {userData.role === 'admin' ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-black border-2 border-black"></div>
                      <span className="font-bold text-black">Full System Access</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-black border-2 border-black"></div>
                      <span className="font-bold text-black">User Management</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-black border-2 border-black"></div>
                      <span className="font-bold text-black">Settings & Configuration</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-black border-2 border-black"></div>
                      <span className="font-bold text-black">Analytics & Reports</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-black border-2 border-black"></div>
                      <span className="font-bold text-black">View Personal Data</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-black border-2 border-black"></div>
                      <span className="font-bold text-black">Edit Profile</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-black border-2 border-black"></div>
                      <span className="font-bold text-black">Basic Features</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="border-4 border-black p-6 bg-[#FF005C] mb-6 transform -rotate-1">
              <h2 className="text-2xl font-bold text-white uppercase mb-4">Quick Stats</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white border-4 border-black p-4 text-center">
                  <div className="text-3xl font-bold text-black">42</div>
                  <div className="text-sm font-bold text-black uppercase mt-1">Tasks</div>
                </div>
                <div className="bg-white border-4 border-black p-4 text-center">
                  <div className="text-3xl font-bold text-black">18</div>
                  <div className="text-sm font-bold text-black uppercase mt-1">Projects</div>
                </div>
                <div className="bg-white border-4 border-black p-4 text-center">
                  <div className="text-3xl font-bold text-black">99%</div>
                  <div className="text-sm font-bold text-black uppercase mt-1">Complete</div>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              disabled={loading}
              className="w-full bg-black text-white border-4 border-black py-4 px-6 font-bold text-lg uppercase tracking-wider hover:bg-[#FF005C] hover:shadow-[8px_8px_0_black] transition-all transform hover:-translate-x-1 hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing Out...' : 'Sign Out'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#00F0FF] font-mono flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-[#FF005C] border-4 border-black transform -rotate-12"></div>
      <div className="absolute bottom-20 right-20 w-40 h-40 bg-[#FFFFFF] border-4 border-black transform rotate-6"></div>
      <div className="absolute top-1/3 right-10 w-24 h-24 bg-[#000000] border-4 border-black"></div>
      
      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="mb-8 transform -rotate-1">
          <h1 className="text-5xl font-bold text-black mb-2 border-4 border-black bg-[#FF005C] p-4 inline-block shadow-[8px_8px_0_black]">
            {authMode === 'signin' ? 'SIGN IN' : 'SIGN UP'}
          </h1>
          <p className="text-lg text-black mt-4 bg-white border-4 border-black p-3 inline-block shadow-[6px_6px_0_black]">
            {authMode === 'signin' ? 'Choose your role & login' : 'Create your account'}
          </p>
        </div>

        {/* Role Selection */}
        <div className="mb-6 transform rotate-1">
          <div className="bg-white border-4 border-black p-4 shadow-[8px_8px_0_black]">
            <p className="text-sm font-bold text-black mb-3 uppercase tracking-wider">Select Role</p>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setSelectedRole('user')}
                disabled={loading}
                className={`p-4 border-4 border-black font-bold uppercase transition-all transform hover:-translate-y-1 hover:shadow-[4px_4px_0_black] disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedRole === 'user'
                    ? 'bg-[#00F0FF] shadow-[4px_4px_0_black]'
                    : 'bg-white'
                }`}
              >
                <User className="mx-auto mb-2" size={32} />
                User
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('admin')}
                disabled={loading}
                className={`p-4 border-4 border-black font-bold uppercase transition-all transform hover:-translate-y-1 hover:shadow-[4px_4px_0_black] disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedRole === 'admin'
                    ? 'bg-[#FF005C] text-white shadow-[4px_4px_0_black]'
                    : 'bg-white'
                }`}
              >
                <Shield className="mx-auto mb-2" size={32} />
                Admin
              </button>
            </div>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white border-4 border-black p-8 shadow-[12px_12px_0_black] transform -rotate-1">
          <form onSubmit={authMode === 'signin' ? handleSignIn : handleSignUp} className="space-y-6">
            {/* Name Input (Sign Up Only) */}
            {authMode === 'signup' && (
              <div className="transform rotate-1">
                <label htmlFor="name" className="block text-sm font-bold text-black mb-2 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <UserPlus className="absolute left-4 top-1/2 transform -translate-y-1/2 text-black" size={20} />
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                    className="w-full pl-12 pr-4 py-4 border-4 border-black bg-white text-black placeholder-black/50 focus:outline-none focus:shadow-[6px_6px_0_black] transition-all font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>
            )}

            {/* Email Input */}
            <div className="transform rotate-1">
              <label htmlFor="email" className="block text-sm font-bold text-black mb-2 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-black" size={20} />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="w-full pl-12 pr-4 py-4 border-4 border-black bg-[#00F0FF] text-black placeholder-black/50 focus:outline-none focus:shadow-[6px_6px_0_black] transition-all font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="your@email.com"
                  required
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="transform -rotate-1">
              <label htmlFor="password" className="block text-sm font-bold text-black mb-2 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-black" size={20} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="w-full pl-12 pr-14 py-4 border-4 border-black bg-[#FF005C] text-white placeholder-white/70 focus:outline-none focus:shadow-[6px_6px_0_black] transition-all font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:scale-110 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Confirm Password Input (Sign Up Only) */}
            {authMode === 'signup' && (
              <div className="transform rotate-1">
                <label htmlFor="confirmPassword" className="block text-sm font-bold text-black mb-2 uppercase tracking-wider">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-black" size={20} />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    className="w-full pl-12 pr-14 py-4 border-4 border-black bg-white text-black placeholder-black/50 focus:outline-none focus:shadow-[6px_6px_0_black] transition-all font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-black hover:scale-110 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
            )}

            {/* Remember Me & Forgot Password (Sign In Only) */}
            {authMode === 'signin' && (
              <div className="flex items-center justify-between transform rotate-1">
                <label className="flex items-center cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading}
                    className="w-6 h-6 border-4 border-black appearance-none checked:bg-black cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <span className="ml-3 text-sm font-bold text-black uppercase">Remember me</span>
                </label>
                <a href="#" className="text-sm font-bold text-black uppercase hover:bg-[#FF005C] hover:px-2 hover:py-1 transition-all border-2 border-transparent hover:border-black">
                  Forgot?
                </a>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-black text-white border-4 border-black py-4 px-6 font-bold text-lg uppercase tracking-wider hover:bg-[#FF005C] hover:shadow-[8px_8px_0_black] transition-all transform hover:-translate-x-1 hover:-translate-y-1 flex items-center justify-center gap-3 group disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={24} />
                  {authMode === 'signin' ? 'Signing In...' : 'Creating Account...'}
                </>
              ) : (
                <>
                  {authMode === 'signin' ? `Sign In as ${selectedRole}` : `Create ${selectedRole} Account`}
                  <ArrowRight className="group-hover:translate-x-2 transition-transform" size={24} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-8 flex items-center gap-4">
            <div className="flex-1 h-1 bg-black"></div>
            <span className="text-black font-bold uppercase text-sm">OR</span>
            <div className="flex-1 h-1 bg-black"></div>
          </div>

          {/* Google Login Button */}
          {isGoogleConfigured ? (
            <div className="flex justify-center">
              <div className="border-4 border-black p-2 bg-white shadow-[6px_6px_0_black] hover:shadow-[8px_8px_0_black] transition-all transform hover:-translate-x-1 hover:-translate-y-1">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  useOneTap
                  theme="outline"
                  size="large"
                  text={authMode === 'signin' ? 'continue_with' : 'signup_with'}
                  shape="rectangular"
                />
              </div>
            </div>
          ) : (
            <div className="bg-[#FF005C] border-4 border-black p-4 shadow-[6px_6px_0_black]">
              <p className="text-white font-bold uppercase mb-2">⚠️ Google Sign-In Not Configured</p>
              <p className="text-white text-sm mb-3">
                To enable Google authentication, you need to:
              </p>
              <ol className="text-white text-sm space-y-1 list-decimal list-inside">
                <li>Get a Google OAuth Client ID</li>
                <li>Add it to your <code className="bg-black px-1">.env</code> file</li>
                <li>Restart the dev server</li>
              </ol>
              <p className="text-white text-xs mt-3">
                See <code className="bg-black px-1">README.md</code> for detailed instructions
              </p>
            </div>
          )}

          {/* Switch Auth Mode Link */}
          <div className="mt-8 text-center transform -rotate-1">
            <p className="text-black font-bold">
              {authMode === 'signin' ? "Don't have an account?" : "Already have an account?"}{' '}
              <button
                type="button"
                onClick={switchAuthMode}
                disabled={loading}
                className="text-black underline decoration-4 decoration-[#FF005C] hover:bg-[#FF005C] hover:no-underline hover:px-2 hover:py-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {authMode === 'signin' ? 'SIGN UP' : 'SIGN IN'}
              </button>
            </p>
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-6 transform rotate-1">
          <p className="text-sm text-black bg-white border-4 border-black p-3 inline-block shadow-[6px_6px_0_black]">
            🔒 Powered by Supabase
          </p>
        </div>
      </div>
    </div>
  )
}

export default App
