import { useCallback, useEffect, useState } from 'react'

// 👇 កុំភ្លេចជំនួសដោយ Web app URL ពិតរបស់អ្នក (ពី src/App.jsx ចាស់)
const API_URL = 'https://script.google.com/macros/s/AKfycbz4ZvSayOE_dtnd1gmL1wVJ28eJW99gKB8b5a8xpD6iFvzMD1KCq8-vdT6n1nJ7bCJkkQ/exec'

// 👇 ព័ត៌មានអ្នកគ្រប់គ្រងប្រព័ន្ធ (អាចកែ Username/Password នៅទីនេះបាន)
const ADMIN_NAME = 'ហម ម៉ាលីនដា'
const ADMIN_USERNAME = 'admin'
const ADMIN_PASSWORD = '123456'

const STORAGE_KEY_STUDENTS = 'ct_club_students_v1'
const STORAGE_KEY_RECORDS = 'ct_club_attendance_v1'
const STORAGE_KEY_AUTH = 'ct_club_auth_v1'

const DEFAULT_STUDENTS = [
  { id: '1', name: 'សុខ ដារ៉ា', gender: 'ប្រុស', grade: 'ថ្នាក់ទី ៤' },
  { id: '2', name: 'ចាន់ ស្រីនី', gender: 'ស្រី', grade: 'ថ្នាក់ទី ៤' },
  { id: '3', name: 'វណ្ណ វិសាល', gender: 'ប្រុស', grade: 'ថ្នាក់ទី ៥' },
]

const GRADES = ['ទាំងអស់', 'ថ្នាក់ទី ៤', 'ថ្នាក់ទី ៥', 'ថ្នាក់ទី ៦']

const isApiConfigured = () =>
  Boolean(API_URL && API_URL.startsWith('https://script.google.com/'))

function getTodayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDateDMY(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

function getInitials(name) {
  if (!name) return 'ស'
  const parts = name.trim().split(/\s+/)
  return parts[0].charAt(0)
}

export default function App() {
  // ===== ស្ថានភាព Login =====
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return (
      localStorage.getItem(STORAGE_KEY_AUTH) === 'true' ||
      sessionStorage.getItem(STORAGE_KEY_AUTH) === 'true'
    )
  })
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loginError, setLoginError] = useState('')

  // ===== ស្ថានភាពទិន្នន័យ =====
  const [students, setStudents] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_STUDENTS)
    return saved ? JSON.parse(saved) : DEFAULT_STUDENTS
  })
  const [records, setRecords] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_RECORDS)
    return saved ? JSON.parse(saved) : {}
  })

  const [selectedDate, setSelectedDate] = useState(getTodayISO())
  const [gradeFilter, setGradeFilter] = useState('ទាំងអស់')
  const [searchQuery, setSearchQuery] = useState('')
  const [newName, setNewName] = useState('')
  const [newGender, setNewGender] = useState('ប្រុស')
  const [newGrade, setNewGrade] = useState('ថ្នាក់ទី ៤')

  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const [nowTime, setNowTime] = useState(() => new Date())

  // នាឡិកាផ្ទាល់
  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text })
    window.clearTimeout(window.__noticeTimer)
    window.__noticeTimer = window.setTimeout(() => {
      setNotice(null)
    }, 4500)
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(students))
  }, [students])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records))
  }, [records])

  const loadFromSheets = useCallback(async () => {
    if (!isApiConfigured()) {
      showNotice(
        'info',
        'មិនទាន់បានដាក់ API_URL ទេ — កំពុងប្រើទិន្នន័យបណ្តោះអាសន្នលើកុំព្យូទ័រ។'
      )
      return
    }
    setIsLoading(true)
    try {
      const res = await fetch(API_URL)
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'ទាញទិន្នន័យមិនបានសម្រេច')
      setStudents(Array.isArray(data.students) ? data.students : [])
      setRecords(
        data.records && typeof data.records === 'object' ? data.records : {}
      )
      showNotice('success', 'បានទាញទិន្នន័យថ្មីពី Google Sheets រួចរាល់!')
    } catch (err) {
      console.error(err)
      showNotice(
        'error',
        'មិនអាចភ្ជាប់ទៅ Google Sheets បានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ឬ URL។'
      )
    } finally {
      setIsLoading(false)
    }
  }, [showNotice])

  useEffect(() => {
    if (isLoggedIn) {
      loadFromSheets()
    }
  }, [isLoggedIn, loadFromSheets])

  // ===== មុខងារ Login / Logout =====
  const handleLogin = (e) => {
    e.preventDefault()
    if (
      username.trim() === ADMIN_USERNAME &&
      password === ADMIN_PASSWORD
    ) {
      if (rememberMe) {
        localStorage.setItem(STORAGE_KEY_AUTH, 'true')
      } else {
        sessionStorage.setItem(STORAGE_KEY_AUTH, 'true')
      }
      setLoginError('')
      setIsLoggedIn(true)
    } else {
      setLoginError('ឈ្មោះអ្នកប្រើប្រាស់ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ!')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY_AUTH)
    sessionStorage.removeItem(STORAGE_KEY_AUTH)
    setIsLoggedIn(false)
    setUsername('')
    setPassword('')
    setLoginError('')
  }

  // ===== ផ្ទាំង Login =====
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 flex items-center justify-center p-4">
        {/* Background Glow Shapes */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-blue-600/10 blur-3xl" />

        <div className="relative w-full max-w-md">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40 overflow-hidden">
            {/* Card Header */}
            <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 px-8 pt-8 pb-7 text-center text-white">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center shadow-inner mb-4">
                <svg
                  className="w-9 h-9 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">
                ប្រព័ន្ធចុះវត្តមានសិស្ស
              </h1>
              <p className="text-blue-100 text-sm mt-1">
                ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ
              </p>

              <div className="mt-4 inline-flex items-center gap-2 bg-white/15 border border-white/25 rounded-full px-3.5 py-1 text-xs font-medium text-white">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                អ្នកគ្រប់គ្រងប្រព័ន្ធ៖ {ADMIN_NAME}
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleLogin} className="p-8 space-y-5">
              {loginError && (
                <div className="flex items-center gap-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl px-3.5 py-2.5">
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  ឈ្មោះអ្នកប្រើប្រាស់
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </span>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="បញ្ចូលឈ្មោះអ្នកប្រើប្រាស់"
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  ពាក្យសម្ងាត់
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="បញ្ចូលពាក្យសម្ងាត់"
                    className="w-full pl-11 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-indigo-600 cursor-pointer"
                    aria-label="បង្ហាញ ឬលាក់ពាក្យសម្ងាត់"
                  >
                    {showPassword ? (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M3 3l18 18"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  ចងចាំការចូលប្រព័ន្ធ
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition active:scale-[0.99] cursor-pointer"
              >
                ចូលប្រើប្រាស់ប្រព័ន្ធ
              </button>

              <p className="text-center text-xs text-slate-400 pt-1">
                © {new Date().getFullYear()} ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ
              </p>
            </form>
          </div>
        </div>
      </div>
    )
  }

  // ===== ទិន្នន័យសម្រាប់ Dashboard =====
  const dayRecord = records[selectedDate] || {}

  const filteredStudents = students.filter((s) => {
    const matchGrade = gradeFilter === 'ទាំងអស់' || s.grade === gradeFilter
    const q = searchQuery.trim().toLowerCase()
    const matchSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.grade.toLowerCase().includes(q)
    return matchGrade && matchSearch
  })

  const setStatus = (studentId, status) => {
    setRecords((prev) => ({
      ...prev,
      [selectedDate]: {
        ...(prev[selectedDate] || {}),
        [studentId]: status,
      },
    }))
  }

  const markAllPresent = () => {
    const updatedDay = { ...dayRecord }
    filteredStudents.forEach((s) => {
      updatedDay[s.id] = 'present'
    })
    setRecords((prev) => ({
      ...prev,
      [selectedDate]: updatedDay,
    }))
  }

  const addStudent = async (e) => {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) return

    const newStudent = {
      id: Date.now().toString(),
      name: trimmed,
      gender: newGender,
      grade: newGrade,
    }

    setStudents((prev) => [...prev, newStudent])
    setNewName('')

    if (!isApiConfigured()) {
      showNotice('info', `បានបន្ថែម «${trimmed}» (ក្នុងម៉ាស៊ីន)។`)
      return
    }

    setIsSaving(true)
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'addStudent', student: newStudent }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'Save failed')
      showNotice('success', `បានបន្ថែម «${trimmed}» ទៅ Google Sheets រួចរាល់!`)
    } catch (err) {
      console.error(err)
      showNotice(
        'error',
        'បន្ថែមក្នុងម៉ាស៊ីនរួច តែផ្ញើទៅ Google Sheets មិនបានសម្រេចទេ។'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const removeStudent = async (student) => {
    if (!window.confirm(`តើអ្នកពិតជាចង់លុបឈ្មោះ «${student.name}» មែនទេ?`))
      return

    setStudents((prev) => prev.filter((s) => s.id !== student.id))

    if (!isApiConfigured()) {
      showNotice('info', `បានលុប «${student.name}» (ក្នុងម៉ាស៊ីន)។`)
      return
    }

    setIsSaving(true)
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteStudent', id: student.id }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'Delete failed')
      showNotice(
        'success',
        `បានលុប «${student.name}» ចេញពី Google Sheets រួចរាល់!`
      )
    } catch (err) {
      console.error(err)
      showNotice(
        'error',
        'លុបក្នុងម៉ាស៊ីនរួច តែលុបនៅលើ Google Sheets មិនបានសម្រេចទេ។'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const saveAttendanceToSheets = async () => {
    if (!isApiConfigured()) {
      showNotice(
        'error',
        'សូមដាក់ Web App URL នៅត្រង់ const API_URL ក្នុង src/App.jsx ជាមុនសិន!'
      )
      return
    }

    const entries = students
      .filter((s) => dayRecord[s.id])
      .map((s) => ({
        studentId: s.id,
        name: s.name,
        grade: s.grade,
        status: dayRecord[s.id],
      }))

    if (entries.length === 0) {
      showNotice('info', 'សូមចុះវត្តមានសិស្សយ៉ាងហោចណាស់ ១ នាក់ មុនពេលរក្សាទុក។')
      return
    }

    setIsSaving(true)
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveAttendance',
          date: selectedDate,
          entries,
        }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'Save attendance failed')
      showNotice(
        'success',
        `បានរក្សាទុកវត្តមានថ្ងៃ ${formatDateDMY(selectedDate)} (${entries.length} នាក់) ទៅ Google Sheets រួចរាល់!`
      )
    } catch (err) {
      console.error(err)
      showNotice(
        'error',
        'រក្សាទុកទៅ Google Sheets មិនបានសម្រេចទេ។ សូមសាកល្បងម្តងទៀត។'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const exportCSV = () => {
    const statusLabel = {
      present: 'វត្តមាន',
      absent: 'អវត្តមាន',
      permission: 'ច្បាប់',
    }
    const header = [
      'កាលបរិច្ឆេទ',
      'ល.រ',
      'ឈ្មោះសិស្ស',
      'ភេទ',
      'ថ្នាក់',
      'ស្ថានភាព',
    ]
    const rows = filteredStudents.map((s, idx) => [
      formatDateDMY(selectedDate),
      idx + 1,
      s.name,
      s.gender,
      s.grade,
      statusLabel[dayRecord[s.id]] || 'មិនទាន់ចុះ',
    ])
    const csvContent =
      '\uFEFF' +
      [header, ...rows]
        .map((row) => row.map((cell) => `"${cell}"`).join(','))
        .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `attendance_${selectedDate}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const summary = filteredStudents.reduce(
    (acc, s) => {
      const st = dayRecord[s.id]
      if (st === 'present') acc.present += 1
      else if (st === 'absent') acc.absent += 1
      else if (st === 'permission') acc.permission += 1
      else acc.unmarked += 1
      return acc
    },
    { present: 0, absent: 0, permission: 0, unmarked: 0 }
  )

  const formattedClock = nowTime.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const totalCount = filteredStudents.length
  const presentPercent =
    totalCount > 0 ? Math.round((summary.present / totalCount) * 100) : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-indigo-50/60 flex flex-col">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">
                ប្រព័ន្ធចុះវត្តមានសិស្ស
              </h1>
              <p className="text-xs text-slate-500">
                ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{formattedClock}</span>
            </div>

            <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-1.5">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-600 text-white text-xs font-bold flex items-center justify-center">
                ហ
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-[11px] text-indigo-600 font-medium">
                  អ្នកគ្រប់គ្រងប្រព័ន្ធ
                </p>
                <p className="text-xs font-bold text-slate-800">{ADMIN_NAME}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2 rounded-xl transition cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              ចាកចេញ
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Hero Header */}
        <header className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 text-white rounded-3xl p-6 shadow-xl shadow-indigo-500/15">
          <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute left-1/3 -bottom-16 w-64 h-64 rounded-full bg-cyan-300/15 blur-2xl" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-white/15 border border-white/20 px-3 py-1 rounded-full mb-2">
                អ្នកគ្រប់គ្រងប្រព័ន្ធ៖ {ADMIN_NAME}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                គ្រប់គ្រងវត្តមានប្រចាំថ្ងៃ
              </h2>
              <p className="text-blue-100 text-sm mt-1">
                អត្រាវត្តមានថ្ងៃ {formatDateDMY(selectedDate)}៖{' '}
                <span className="font-bold text-white">{presentPercent}%</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2.5 bg-white/15 backdrop-blur-sm border border-white/20 px-3.5 py-2 rounded-2xl">
                <span className="text-sm font-medium whitespace-nowrap">
                  កាលបរិច្ឆេទ៖
                </span>
                <div className="relative flex items-center justify-between bg-white text-slate-800 rounded-xl px-3 py-1.5 text-sm font-semibold min-w-[138px] shadow-sm">
                  <span>{formatDateDMY(selectedDate)}</span>
                  <span className="ml-2 text-indigo-600">📅</span>
                  <input
                    id="date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="ជ្រើសរើសកាលបរិច្ឆេទ"
                  />
                </div>
              </div>

              <button
                onClick={loadFromSheets}
                disabled={isLoading || isSaving}
                className="inline-flex items-center gap-1.5 bg-white text-indigo-700 hover:bg-blue-50 disabled:opacity-70 text-sm font-semibold px-4 py-2.5 rounded-2xl shadow-sm transition cursor-pointer"
              >
                <svg
                  className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                {isLoading ? 'កំពុងទាញ...' : 'ទាញទិន្នន័យ'}
              </button>
            </div>
          </div>
        </header>

        {/* Notification */}
        {notice && (
          <div
            className={`rounded-2xl px-4 py-3 text-sm font-medium border flex items-center gap-2.5 shadow-sm ${
              notice.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : notice.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-sky-50 text-sky-800 border-sky-200'
            }`}
          >
            <span>
              {notice.type === 'success'
                ? '✅'
                : notice.type === 'error'
                ? '⚠️'
                : 'ℹ️'}
            </span>
            <span>{notice.text}</span>
          </div>
        )}

        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 hover:shadow-md transition flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">សិស្សសរុប</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">
                {totalCount}{' '}
                <span className="text-sm font-medium text-slate-400">នាក់</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-200/70 hover:shadow-md transition flex items-center justify-between">
            <div>
              <p className="text-sm text-emerald-700 font-medium">វត្តមាន</p>
              <p className="text-2xl sm:text-3xl font-bold text-emerald-600 mt-1">
                {summary.present}{' '}
                <span className="text-sm font-medium text-emerald-400">
                  នាក់
                </span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-rose-200/70 hover:shadow-md transition flex items-center justify-between">
            <div>
              <p className="text-sm text-rose-700 font-medium">អវត្តមាន</p>
              <p className="text-2xl sm:text-3xl font-bold text-rose-600 mt-1">
                {summary.absent}{' '}
                <span className="text-sm font-medium text-rose-400">នាក់</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-200/70 hover:shadow-md transition flex items-center justify-between">
            <div>
              <p className="text-sm text-amber-700 font-medium">ច្បាប់</p>
              <p className="text-2xl sm:text-3xl font-bold text-amber-600 mt-1">
                {summary.permission}{' '}
                <span className="text-sm font-medium text-amber-400">នាក់</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </section>

        {/* Add Student Card */}
        <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
            <span className="w-2 h-5 rounded-full bg-indigo-600" />
            បន្ថែមសិស្សថ្មី
          </h3>
          <form
            onSubmit={addStudent}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <input
              type="text"
              placeholder="វាយឈ្មោះសិស្ស..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            />
            <select
              value={newGender}
              onChange={(e) => setNewGender(e.target.value)}
              className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              <option value="ប្រុស">ប្រុស</option>
              <option value="ស្រី">ស្រី</option>
            </select>
            <select
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
              className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              <option value="ថ្នាក់ទី ៤">ថ្នាក់ទី ៤</option>
              <option value="ថ្នាក់ទី ៥">ថ្នាក់ទី ៥</option>
              <option value="ថ្នាក់ទី ៦">ថ្នាក់ទី ៦</option>
            </select>
            <button
              type="submit"
              disabled={isSaving}
              className="sm:col-span-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-60 text-white font-semibold rounded-xl px-4 py-2.5 text-sm shadow-sm transition cursor-pointer"
            >
              + បន្ថែមសិស្ស
            </button>
          </form>
        </section>

        {/* Attendance Table Card */}
        <section className="bg-white rounded-3xl shadow-sm border border-slate-200/70 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              {/* Grade Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {GRADES.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGradeFilter(g)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                      gradeFilter === g
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>

              {/* Search Input */}
              <div className="relative w-full lg:w-64">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                    />
                  </svg>
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ស្វែងរកឈ្មោះសិស្ស..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                onClick={markAllPresent}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
              >
                ✓ វត្តមានទាំងអស់
              </button>
              <button
                onClick={saveAttendanceToSheets}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl shadow-xs transition cursor-pointer"
              >
                {isSaving ? 'កំពុងរក្សាទុក...' : '💾 រក្សាទុកទៅ Google Sheets'}
              </button>
              <button
                onClick={exportCSV}
                className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
              >
                ↓ ទាញយក CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/90 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4 font-semibold w-14 text-center">
                    ល.រ
                  </th>
                  <th className="py-3.5 px-4 font-semibold">ឈ្មោះសិស្ស</th>
                  <th className="py-3.5 px-4 font-semibold">ភេទ</th>
                  <th className="py-3.5 px-4 font-semibold">ថ្នាក់</th>
                  <th className="py-3.5 px-4 font-semibold text-center">
                    ស្ថានភាព ({formatDateDMY(selectedDate)})
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-right w-20">
                    សកម្មភាព
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-slate-400"
                    >
                      មិនមានទិន្នន័យសិស្សទេ
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s, idx) => {
                    const st = dayRecord[s.id]
                    return (
                      <tr
                        key={s.id}
                        className="hover:bg-indigo-50/35 transition"
                      >
                        <td className="py-3.5 px-4 text-center text-slate-500 font-medium">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                                s.gender === 'ស្រី'
                                  ? 'bg-pink-100 text-pink-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {getInitials(s.name)}
                            </div>
                            <span className="font-semibold text-slate-800">
                              {s.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full ${
                              s.gender === 'ស្រី'
                                ? 'bg-pink-50 text-pink-700 border border-pink-100'
                                : 'bg-blue-50 text-blue-700 border border-blue-100'
                            }`}
                          >
                            {s.gender}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-block text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                            {s.grade}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setStatus(s.id, 'present')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                st === 'present'
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                              }`}
                            >
                              វត្តមាន
                            </button>
                            <button
                              onClick={() => setStatus(s.id, 'absent')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                st === 'absent'
                                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                  : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                              }`}
                            >
                              អវត្តមាន
                            </button>
                            <button
                              onClick={() => setStatus(s.id, 'permission')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                st === 'permission'
                                  ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                                  : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'
                              }`}
                            >
                              ច្បាប់
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => removeStudent(s)}
                            disabled={isSaving}
                            className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2.5 py-1 rounded-lg disabled:opacity-50 text-xs font-semibold transition cursor-pointer"
                          >
                            លុប
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-500 border-t border-slate-200/70 bg-white/60">
        ប្រព័ន្ធចុះវត្តមានសិស្ស — ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ | អ្នកគ្រប់គ្រងប្រព័ន្ធ៖{' '}
        <span className="font-semibold text-slate-700">{ADMIN_NAME}</span>
      </footer>
    </div>
  )
}