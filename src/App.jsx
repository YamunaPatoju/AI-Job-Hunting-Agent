
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './App.css'

const roles = [
  'Python Developer',
  'Software Developer',
  'AI / ML Engineer',
  'Cybersecurity / SOC Analyst',
  'Software Testing / QA',
  'Data Analyst',
  'Technical Internship',
]

const locations = [
  'Hyderabad', 'Bangalore', 'Chennai', 'Visakhapatnam',
  'Pune', 'Mumbai', 'Delhi', 'Gurgaon', 'Noida',
  'Remote', 'Anywhere in India',
]

const inputStyle = {
  width: '100%',
  padding: '11px',
  marginTop: '6px',
  marginBottom: '14px',
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  boxSizing: 'border-box',
}

const buttonStyle = {
  padding: '12px 18px',
  border: 'none',
  borderRadius: '8px',
  background: '#2563eb',
  color: 'white',
  cursor: 'pointer',
  fontWeight: '600',
}

function EligibilityDetails({ job }) {
  return (
    <div
      style={{
        background: '#f0f9ff',
        border: '1px solid #bae6fd',
        borderRadius: '8px',
        padding: '12px',
        margin: '12px 0',
      }}
    >
      <p>
        <strong>Job Category:</strong>{' '}
        {job.jobCategory || 'Not specified'}
      </p>

      <p>
        <strong>Experience Required:</strong>{' '}
        {job.experienceRequired || job.experience_years || 'Not specified'}
      </p>

      <p>
        <strong>Experience Level:</strong>{' '}
        {job.experienceLevel || 'Needs Review'}
      </p>

      <p style={{ marginBottom: 0 }}>
        <strong>Fresher Eligibility:</strong>{' '}
        <span
          style={{
            color:
              job.fresherEligible === 'Yes'
                ? '#15803d'
                : job.fresherEligible === 'No'
                  ? '#dc2626'
                  : '#b45309',
            fontWeight: '600',
          }}
        >
          {job.fresherEligible || 'Needs Review'}
        </span>
      </p>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const [isLogin, setIsLogin] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMessage, setAuthMessage] = useState('')

  const [profile, setProfile] = useState({
    full_name: '',
    college: '',
    degree: '',
    graduation_year: '2027',
    preferred_roles: [],
    preferred_locations: [],
  })

  const [profileLoading, setProfileLoading] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')

  const [resumeFile, setResumeFile] = useState(null)
  const [resumeLoading, setResumeLoading] = useState(false)
  const [resumeMessage, setResumeMessage] = useState('')
  const [savedResume, setSavedResume] = useState(null)

  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(false)
  const [jobsError, setJobsError] = useState('')
  const [jobSearch, setJobSearch] = useState('')
  const [jobTypeFilter, setJobTypeFilter] = useState('All')

  const [jobMatches, setJobMatches] = useState([])
  const [matchesLoading, setMatchesLoading] = useState(false)
  const [matchesError, setMatchesError] = useState('')

  useEffect(() => {
    let mounted = true

    const initialize = async () => {
      const { data } = await supabase.auth.getSession()

      if (mounted) {
        setUser(data.session?.user ?? null)
        setLoading(false)
      }
    }

    initialize()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (user) {
      loadProfile()
      loadResume()
      loadJobs()
      loadJobMatches()
    } else {
      setSavedResume(null)
      setResumeFile(null)
      setJobs([])
      setJobMatches([])
    }
  }, [user])

  const loadProfile = async () => {
    const { data, error } = await supabase
      .from('student_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      setProfileMessage('Could not load profile: ' + error.message)
      return
    }

    if (data) {
      setProfile({
        full_name: data.full_name || '',
        college: data.college || '',
        degree: data.degree || '',
        graduation_year: String(data.graduation_year || 2027),
        preferred_roles: data.preferred_roles || [],
        preferred_locations: data.preferred_locations || [],
      })
    }
  }

  const loadResume = async () => {
    const { data, error } = await supabase
      .from('student_resumes')
      .select('*')
      .eq('student_id', user.id)
      .order('uploaded_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      setResumeMessage('Could not load resume details: ' + error.message)
      return
    }

    setSavedResume(data || null)
  }

  const loadJobs = async () => {
    setJobsLoading(true)
    setJobsError('')

    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false })

    setJobsLoading(false)

    if (error) {
      setJobsError('Could not load jobs: ' + error.message)
      return
    }

    setJobs(data || [])
  }

  const loadJobMatches = async () => {
    if (!user) return

    setMatchesLoading(true)
    setMatchesError('')

    const { data: matchData, error: matchError } = await supabase
      .from('job_matches')
      .select('*')
      .eq('student_id', user.id)
      .order('match_score', { ascending: false, nullsFirst: false })

    if (matchError) {
      setMatchesError('Could not load job matches: ' + matchError.message)
      setMatchesLoading(false)
      return
    }

    if (!matchData || matchData.length === 0) {
      setJobMatches([])
      setMatchesLoading(false)
      return
    }

    const jobIds = [...new Set(matchData.map((match) => match.job_id))]

    const { data: jobData, error: jobError } = await supabase
      .from('jobs')
      .select('*')
      .in('id', jobIds)

    if (jobError) {
      setMatchesError('Could not load matched job details: ' + jobError.message)
      setMatchesLoading(false)
      return
    }

    const jobMap = new Map(
      (jobData || []).map((job) => [String(job.id), job])
    )

    const combinedMatches = matchData
      .map((match) => ({
        ...match,
        job: jobMap.get(String(match.job_id)) || null,
      }))
      .filter((match) => match.job)

    setJobMatches(combinedMatches)
    setMatchesLoading(false)
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthMessage('Please wait...')

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      setAuthMessage(error ? error.message : 'Login successful!')
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
        },
      })

      setAuthMessage(
        error
          ? error.message
          : 'Registration successful! Check your email if confirmation is required.'
      )
    }
  }

  const handleForgotPassword = async () => {
    if (!email) {
      setAuthMessage('Enter your email address first.')
      return
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })

    setAuthMessage(
      error ? error.message : 'Password reset email sent. Check your inbox.'
    )
  }

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()
    setAuthMessage(error ? error.message : 'Logged out successfully.')
  }

  const handleProfileChange = (e) => {
    const { name, value } = e.target

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const toggleSelection = (field, value) => {
    setProfile((previous) => {
      const current = previous[field]

      return {
        ...previous,
        [field]: current.includes(value)
          ? current.filter((item) => item !== value)
          : [...current, value],
      }
    })
  }

  const saveProfile = async (e) => {
    e.preventDefault()
    setProfileLoading(true)
    setProfileMessage('Saving profile...')

    const { error } = await supabase
      .from('student_profiles')
      .upsert({
        id: user.id,
        full_name: profile.full_name,
        college: profile.college,
        degree: profile.degree,
        graduation_year: Number(profile.graduation_year),
        preferred_roles: profile.preferred_roles,
        preferred_locations: profile.preferred_locations,
      })

    setProfileLoading(false)

    setProfileMessage(
      error ? 'Error: ' + error.message : 'Student profile saved successfully!'
    )
  }

  const handleResumeUpload = async (e) => {
    e.preventDefault()

    if (!resumeFile) {
      setResumeMessage('Please select a PDF resume first.')
      return
    }

    if (
      resumeFile.type !== 'application/pdf' &&
      !resumeFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setResumeMessage('Only PDF files are allowed.')
      return
    }

    if (resumeFile.size > 5 * 1024 * 1024) {
      setResumeMessage('File size must be 5 MB or less.')
      return
    }

    setResumeLoading(true)
    setResumeMessage('Uploading your resume...')

    const safeFileName = resumeFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const filePath = `${user.id}/${Date.now()}-${safeFileName}`

    const { error: uploadError } = await supabase.storage
      .from('student-resumes')
      .upload(filePath, resumeFile, {
        contentType: 'application/pdf',
        upsert: false,
      })

    if (uploadError) {
      setResumeLoading(false)
      setResumeMessage('Upload failed: ' + uploadError.message)
      return
    }

    const { data, error: recordError } = await supabase
      .from('student_resumes')
      .insert({
        student_id: user.id,
        file_name: resumeFile.name,
        file_path: filePath,
      })
      .select()
      .single()

    if (recordError) {
      await supabase.storage
        .from('student-resumes')
        .remove([filePath])

      setResumeLoading(false)
      setResumeMessage('Could not save resume record: ' + recordError.message)
      return
    }

    setSavedResume(data)
    setResumeFile(null)
    setResumeLoading(false)
    setResumeMessage('Resume uploaded successfully!')
    e.target.reset()
  }

  const filteredJobs = jobs.filter((job) => {
    const searchText = jobSearch.toLowerCase()

    const matchesSearch = [
      job.title,
      job.company,
      job.location,
      job.skills,
      job.jobCategory,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(searchText))

    const matchesType =
      jobTypeFilter === 'All' ||
      String(job.job_type || '').toLowerCase() === jobTypeFilter.toLowerCase()

    return matchesSearch && matchesType
  })

  if (loading) {
    return <div style={{ padding: '40px' }}>Loading...</div>
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f3f4f6',
        padding: '30px 16px',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: '1000px',
          margin: '0 auto',
          background: 'white',
          padding: '30px',
          borderRadius: '14px',
          boxShadow: '0 4px 18px rgba(0,0,0,0.06)',
        }}
      >
        <h1 style={{ color: '#1d4ed8', marginTop: 0 }}>
          AI Job Hunting Agent
        </h1>

        <p style={{ color: '#6b7280' }}>
          Discover opportunities that match your career goals.
        </p>

        {!user ? (
          <div>
            <h2>{isLogin ? 'Student Login' : 'Create Student Account'}</h2>

            <form onSubmit={handleAuth}>
              {!isLogin && (
                <>
                  <label>Full Name</label>
                  <input
                    style={inputStyle}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Enter your full name"
                  />
                </>
              )}

              <label>Email Address</label>
              <input
                style={inputStyle}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter your email"
              />

              <label>Password</label>
              <input
                style={inputStyle}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
              />

              <button style={buttonStyle} type="submit">
                {isLogin ? 'Login' : 'Register'}
              </button>
            </form>

            {isLogin && (
              <p>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: '#2563eb',
                    cursor: 'pointer',
                  }}
                >
                  Forgot password?
                </button>
              </p>
            )}

            <p>{authMessage}</p>

            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin)
                setAuthMessage('')
              }}
              style={{
                border: 'none',
                background: 'none',
                color: '#2563eb',
                cursor: 'pointer',
              }}
            >
              {isLogin
                ? 'New student? Create an account'
                : 'Already registered? Login'}
            </button>
          </div>
        ) : (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <h2>Student Dashboard</h2>
              <button
                type="button"
                style={{ ...buttonStyle, background: '#dc2626' }}
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>

            <p style={{ color: '#6b7280' }}>Logged in as {user.email}</p>

            <hr />

            <h2>Student Profile</h2>

            <form onSubmit={saveProfile}>
              <label>Full Name</label>
              <input
                style={inputStyle}
                name="full_name"
                value={profile.full_name}
                onChange={handleProfileChange}
                required
                placeholder="Enter your full name"
              />

              <label>College</label>
              <input
                style={inputStyle}
                name="college"
                value={profile.college}
                onChange={handleProfileChange}
                placeholder="Enter your college"
              />

              <label>Degree</label>
              <input
                style={inputStyle}
                name="degree"
                value={profile.degree}
                onChange={handleProfileChange}
                placeholder="Example: B.Tech CSE (AI & ML)"
              />

              <label>Graduation Year</label>
              <select
                style={inputStyle}
                name="graduation_year"
                value={profile.graduation_year}
                onChange={handleProfileChange}
              >
                {[2026, 2027, 2028, 2029, 2030].map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>

              <h3>Preferred Job Roles</h3>

              {roles.map((role) => (
                <label key={role} style={{ display: 'block', marginBottom: '10px' }}>
                  <input
                    type="checkbox"
                    checked={profile.preferred_roles.includes(role)}
                    onChange={() => toggleSelection('preferred_roles', role)}
                  />{' '}
                  {role}
                </label>
              ))}

              <h3>Preferred Locations</h3>

              {locations.map((location) => (
                <label key={location} style={{ display: 'block', marginBottom: '10px' }}>
                  <input
                    type="checkbox"
                    checked={profile.preferred_locations.includes(location)}
                    onChange={() => toggleSelection('preferred_locations', location)}
                  />{' '}
                  {location}
                </label>
              ))}

              <button type="submit" style={buttonStyle} disabled={profileLoading}>
                {profileLoading ? 'Saving...' : 'Save Student Profile'}
              </button>
            </form>

            <p>{profileMessage}</p>

            <hr />

            <h2>Upload Your Resume</h2>
            <p style={{ color: '#6b7280' }}>
              Upload your latest resume in PDF format. Maximum file size: 5 MB.
            </p>

            <form onSubmit={handleResumeUpload}>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => {
                  setResumeFile(e.target.files?.[0] || null)
                  setResumeMessage('')
                }}
                style={{ marginBottom: '16px', display: 'block' }}
              />

              <button type="submit" style={buttonStyle} disabled={resumeLoading}>
                {resumeLoading ? 'Uploading...' : 'Upload Resume'}
              </button>
            </form>

            <p>{resumeMessage}</p>

            {savedResume && (
              <div
                style={{
                  marginTop: '16px',
                  padding: '14px',
                  background: '#eff6ff',
                  borderRadius: '8px',
                }}
              >
                <strong>Latest uploaded resume</strong>
                <p style={{ marginBottom: 0 }}>{savedResume.file_name}</p>
                <small>
                  Uploaded: {new Date(savedResume.uploaded_at).toLocaleString()}
                </small>
              </div>
            )}

            <hr />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <h2>My Job Matches</h2>
                <p style={{ color: '#6b7280' }}>
                  Jobs ranked using skills extracted from your uploaded resume.
                </p>
              </div>

              <button
                type="button"
                style={buttonStyle}
                onClick={loadJobMatches}
                disabled={matchesLoading}
              >
                {matchesLoading ? 'Refreshing...' : 'Refresh Matches'}
              </button>
            </div>

            {matchesLoading && <p>Loading your job matches...</p>}

            {matchesError && (
              <p style={{ color: '#dc2626' }}>{matchesError}</p>
            )}

            {!matchesLoading && !matchesError && jobMatches.length === 0 && (
              <p>
                No job matches found yet. Upload your resume and run the resume
                matching workflow to generate your matches.
              </p>
            )}

            <div style={{ display: 'grid', gap: '16px' }}>
              {jobMatches.map((match) => (
                <div
                  key={match.id}
                  style={{
                    border: '1px solid #dbeafe',
                    borderRadius: '12px',
                    padding: '18px',
                    background: '#f8fbff',
                  }}
                >
                  <h3 style={{ marginTop: 0, color: '#1d4ed8' }}>
                    {match.job.title || 'Untitled Job'}
                  </h3>

                  <p>
                    <strong>Company:</strong> {match.job.company || 'Not specified'}
                  </p>

                  <p>
                    <strong>Location:</strong> {match.job.location || 'Not specified'}
                  </p>

                  <EligibilityDetails job={match.job} />

                  <p>
                    <strong>Match Score:</strong>{' '}
                    {match.match_score === null
                      ? 'Not available'
                      : `${Number(match.match_score).toFixed(2)}%`}
                  </p>

                  <p>
                    <strong>Match Status:</strong>{' '}
                    {match.match_score === null
                      ? 'Needs Review'
                      : match.match_score >= 70
                        ? 'Strong Match'
                        : match.match_score >= 40
                          ? 'Moderate Match'
                          : 'Low Match'}
                  </p>

                  <p>
                    <strong>Matching Skills:</strong>{' '}
                    {match.matching_skills?.length
                      ? match.matching_skills.join(', ')
                      : 'No matching skills found'}
                  </p>

                  <p>
                    <strong>Missing Skills:</strong>{' '}
                    {match.missing_skills?.length
                      ? match.missing_skills.join(', ')
                      : 'Not specified'}
                  </p>

                  <p>
                    <strong>Reason:</strong> {match.match_reason || 'Not available'}
                  </p>

                  <p>
                    <strong>Review Status:</strong> {match.review_status}
                  </p>

                  {match.job.job_url ? (
                    <a
                      href={match.job.job_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        ...buttonStyle,
                        display: 'inline-block',
                        textDecoration: 'none',
                        marginTop: '8px',
                      }}
                    >
                      View Job / Apply
                    </a>
                  ) : (
                    <p style={{ color: '#9ca3af' }}>
                      Application link not available.
                    </p>
                  )}
                </div>
              ))}
            </div>

            <p style={{ color: '#6b7280', fontSize: '13px' }}>
              Match scores are currently based on keyword comparison of resume
              skills against the skills listed in each job. They are not a
              guarantee of eligibility or selection. Verify job availability
              and requirements before applying.
            </p>

            <hr />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <h2>Latest Job Opportunities</h2>
                <p style={{ color: '#6b7280' }}>
                  Jobs collected by our job discovery automation.
                </p>
              </div>

              <button
                type="button"
                style={buttonStyle}
                onClick={loadJobs}
                disabled={jobsLoading}
              >
                {jobsLoading ? 'Refreshing...' : 'Refresh Jobs'}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
                marginBottom: '20px',
              }}
            >
              <input
                style={{ ...inputStyle, flex: '1 1 220px' }}
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Search title, company, location or skills"
              />

              <select
                style={{ ...inputStyle, flex: '0 1 180px' }}
                value={jobTypeFilter}
                onChange={(e) => setJobTypeFilter(e.target.value)}
              >
                <option value="All">All Job Types</option>
                <option value="full-time">Full-time</option>
                <option value="internship">Internship</option>
                <option value="part-time">Part-time</option>
              </select>
            </div>

            <p style={{ color: '#6b7280' }}>
              Showing {filteredJobs.length} of {jobs.length} jobs
            </p>

            {jobsLoading && jobs.length === 0 && <p>Loading job opportunities...</p>}

            {jobsError && <p style={{ color: '#dc2626' }}>{jobsError}</p>}

            {!jobsLoading && !jobsError && jobs.length === 0 && (
              <p>No jobs are available yet. Please check again later.</p>
            )}

            {!jobsLoading && jobs.length > 0 && filteredJobs.length === 0 && (
              <p>No jobs match your search. Try another keyword or filter.</p>
            )}

            <div style={{ display: 'grid', gap: '16px' }}>
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '18px',
                    background: '#ffffff',
                  }}
                >
                  <h3 style={{ marginTop: 0, color: '#1d4ed8' }}>
                    {job.title || 'Untitled Job'}
                  </h3>

                  <p><strong>Company:</strong> {job.company || 'Not specified'}</p>
                  <p><strong>Location:</strong> {job.location || 'Not specified'}</p>
                  <p><strong>Job Type:</strong> {job.job_type || 'Not specified'}</p>
                  <p><strong>Experience:</strong> {job.experience_years || 'Not specified'}</p>
                  <p><strong>Salary:</strong> {job.salary || 'Not specified'}</p>
                  <p><strong>Skills:</strong> {job.skills || 'Not specified'}</p>
                  <p><strong>Posted Date:</strong> {job.posted_date || 'Not specified'}</p>

                  <EligibilityDetails job={job} />

                  {job.job_url ? (
                    <a
                      href={job.job_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        ...buttonStyle,
                        display: 'inline-block',
                        textDecoration: 'none',
                        marginTop: '8px',
                      }}
                    >
                      View Job / Apply
                    </a>
                  ) : (
                    <p style={{ color: '#9ca3af' }}>
                      Application link not available. Search the company careers page.
                    </p>
                  )}
                </div>
              ))}
            </div>

            <p style={{ marginTop: '20px', color: '#6b7280', fontSize: '13px' }}>
              Job listings are collected automatically. Always verify the
              latest availability and eligibility on the employer's official
              application page before applying.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
