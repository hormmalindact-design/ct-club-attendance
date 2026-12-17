import { useCallback, useEffect, useMemo, useState } from 'react'

// 👇 កុំភ្លេចជំនួសដោយ Web app URL ពិតរបស់អ្នក (ពី src/App.jsx ចាស់)
const API_URL = 'YOUR_WEB_APP_URL_HERE'

// 👇 ព័ត៌មានអ្នកគ្រប់គ្រងប្រព័ន្ធ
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

const KHMER_MONTHS = {
  '01': 'មករា',
  '02': 'កុម្ភៈ',
  '03': 'មីនា',
  '04': 'មេសា',
  '05': 'ឧសភា',
  '06': 'មិថុនា',
  '07': 'កក្កដា',
  '08': 'សីហា',
  '09': 'កញ្ញា',
  '10': 'តុលា',
  '11': 'វិច្ឆិកា',
  '12': 'ធ្នូ',
}

const isApiConfigured = () =>
  Boolean(API_URL && API_URL.startsWith('https://script.google.com/'))

function getTodayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getCurrentMonthISO() {
  return getTodayISO().slice(0, 7) // YYYY-MM
}

function formatDateDMY(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

function formatMonthLabel(ym) {
  if (!ym) return ''
  const [y, m] = ym.split('-')
  return `ខែ${KHMER_MONTHS[m] || m} ឆ្នាំ${y}`
}

function getInitials(name) {
  if (!name) return 'ស'
  return name.trim().charAt(0)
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

  const [activeTab, setActiveTab] = useState('daily') // 'daily' | 'monthly'
  const [selectedDate, setSelectedDate] = useState(getTodayISO())
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthISO())
  const [gradeFilter, setGradeFilter] = useState('ទាំងអស់')
  const [searchQuery, setSearchQuery] = useState('')
  const [newName, setNewName] = useState('')
  const [newGender, setNewGender] = useState('ប្រុស')
  const [newGrade, setNewGrade] = useState('ថ្នាក់ទី ៤')

  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const [nowTime, setNowTime] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text })
    window.clearTimeout(window.__noticeTimer)
    window.__noticeTimer = window.setTimeout(() => setNotice(null), 4500)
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
    if (isLoggedIn) loadFromSheets()
  }, [isLoggedIn, loadFromSheets])

  // ===== សិស្សក្រោយ Filter =====
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchGrade = gradeFilter === 'ទាំងអស់' || s.grade === gradeFilter
      const q = searchQuery.trim().toLowerCase()
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q)
      return matchGrade && matchSearch
    })
  }, [students, gradeFilter, searchQuery])

  // ===== គណនាសង្ខេបវត្តមានប្រចាំខែ =====
  const monthlyDates = useMemo(() => {
    return Object.keys(records)
      .filter((d) => d.startsWith(selectedMonth))
      .sort()
  }, [records, selectedMonth])

  const monthlySummaryRows = useMemo(() => {
    return filteredStudents.map((s) => {
      let present = 0
      let absent = 0
      let permission = 0
      monthlyDates.forEach((d) => {
        const st = records[d]?.[s.id]
        if (st === 'present') present += 1
        else if (st === 'absent') absent += 1
        else if (st === 'permission') permission += 1
      })
      const total = present + absent + permission
      const rate = total > 0 ? Math.round((present / total) * 100) : 0
      return { ...s, present, absent, permission, total, rate }
    })
  }, [filteredStudents, monthlyDates, records])

  const monthlyTotals = useMemo(() => {
    return monthlySummaryRows.reduce(
      (acc, r) => {
        acc.present += r.present
        acc.absent += r.absent
        acc.permission += r.permission
        acc.total += r.total
        return acc
      },
      { present: 0, absent: 0, permission: 0, total: 0 }
    )
  }, [monthlySummaryRows])

  // ===== Login / Logout =====
  const handleLogin = (e) => {
    e.preventDefault()
    if (username.trim() === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      if (rememberMe) localStorage.setItem(STORAGE_KEY_AUTH, 'true')
      else sessionStorage.setItem(STORAGE_KEY_AUTH, 'true')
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
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl" />

        <div className="relative w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/40 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 px-8 pt-8 pb-7 text-center text-white">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center mb-4">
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
            <h1 className="text-2xl font-bold">ប្រព័ន្ធចុះវត្តមានសិស្ស</h1>
            <p className="text-blue-100 text-sm mt-1">
              ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ
            </p>
            <div className="mt-4 inline-flex items-center gap-2 bg-white/15 border border-white/25 rounded-full px-3.5 py-1 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              អ្នកគ្រប់គ្រងប្រព័ន្ធ៖ {ADMIN_NAME}
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-8 space-y-5">
            {loginError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl px-3.5 py-2.5">
                {loginError}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                ឈ្មោះអ្នកប្រើប្រាស់
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="បញ្ចូលឈ្មោះអ្នកប្រើប្រាស់"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                ពាក្យសម្ងាត់
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="បញ្ចូលពាក្យសម្ងាត់"
                  className="w-full px-4 pr-12 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-3.5 text-xs text-slate-500 hover:text-indigo-600 cursor-pointer"
                >
                  {showPassword ? 'លាក់' : 'មើល'}
                </button>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              ចងចាំការចូលប្រព័ន្ធ
            </label>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold text-sm shadow-lg transition cursor-pointer"
            >
              ចូលប្រើប្រាស់ប្រព័ន្ធ
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ===== សកម្មភាពវត្តមាន =====
  const dayRecord = records[selectedDate] || {}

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
    setRecords((prev) => ({ ...prev, [selectedDate]: updatedDay }))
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
      showNotice('error', 'ផ្ញើទៅ Google Sheets មិនបានសម្រេចទេ។')
    } finally {
      setIsSaving(false)
    }
  }

  const removeStudent = async (student) => {
    if (!window.confirm(`តើអ្នកពិតជាចង់លុបឈ្មោះ «${student.name}» មែនទេ?`))
      return
    setStudents((prev) => prev.filter((s) => s.id !== student.id))

    if (!isApiConfigured()) return
    setIsSaving(true)
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteStudent', id: student.id }),
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || 'Delete failed')
      showNotice('success', `បានលុប «${student.name}» រួចរាល់!`)
    } catch (err) {
      console.error(err)
      showNotice('error', 'លុបនៅលើ Google Sheets មិនបានសម្រេចទេ។')
    } finally {
      setIsSaving(false)
    }
  }

  const saveAttendanceToSheets = async () => {
    if (!isApiConfigured()) {
      showNotice('error', 'សូមដាក់ Web App URL ត្រង់ API_URL ជាមុនសិន!')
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
      showNotice('info', 'សូមចុះវត្តមានសិស្សយ៉ាងហោចណាស់ ១ នាក់។')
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
        `បានរក្សាទុកវត្តមានថ្ងៃ ${formatDateDMY(selectedDate)} (${entries.length} នាក់) និងផ្ញើទៅ Telegram រួចរាល់!`
      )
    } catch (err) {
      console.error(err)
      showNotice('error', 'រក្សាទុកទៅ Google Sheets មិនបានសម្រេចទេ។')
    } finally {
      setIsSaving(false)
    }
  }

  const exportDailyCSV = () => {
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
    downloadCSV(`attendance_${selectedDate}.csv`, header, rows)
  }

  const exportMonthlyCSV = () => {
    const header = [
      'ខែ-ឆ្នាំ',
      'ល.រ',
      'ឈ្មោះសិស្ស',
      'ភេទ',
      'ថ្នាក់',
      'វត្តមាន',
      'អវត្តមាន',
      'ច្បាប់',
      'សរុបបានចុះ',
      'អត្រាវត្តមាន (%)',
    ]
    const rows = monthlySummaryRows.map((r, idx) => [
      formatMonthLabel(selectedMonth),
      idx + 1,
      r.name,
      r.gender,
      r.grade,
      r.present,
      r.absent,
      r.permission,
      r.total,
      `${r.rate}%`,
    ])
    downloadCSV(`monthly_summary_${selectedMonth}.csv`, header, rows)
  }

  const downloadCSV = (filename, header, rows) => {
    const csvContent =
      '\uFEFF' +
      [header, ...rows]
        .map((row) => row.map((cell) => `"${cell}"`).join(','))
        .join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const handlePrintA4 = () => {
    window.print()
  }

  const summary = filteredStudents.reduce(
    (acc, s) => {
      const st = dayRecord[s.id]
      if (st === 'present') acc.present += 1
      else if (st === 'absent') acc.absent += 1
      else if (st === 'permission') acc.permission += 1
      return acc
    },
    { present: 0, absent: 0, permission: 0 }
  )

  const formattedClock = nowTime.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const totalCount = filteredStudents.length
  const presentPercent =
    totalCount > 0 ? Math.round((summary.present / totalCount) * 100) : 0

  const statusTextKh = {
    present: 'វត្តមាន',
    absent: 'អវត្តមាន',
    permission: 'ច្បាប់',
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-indigo-50/60 flex flex-col">
      {/* កំណត់ទំហំក្រដាស A4 ពេល Print */}
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* ===== Top Navbar (លាក់ពេល Print) ===== */}
      <nav className="print:hidden sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-md">
              💻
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

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2 bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{formattedClock}</span>
            </div>
            <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-1.5">
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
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
              className="text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2 rounded-xl transition cursor-pointer"
            >
              ចាកចេញ
            </button>
          </div>
        </div>
      </nav>

      {/* ===== ផ្ទាំងកម្មវិធីលើអេក្រង់ (លាក់ពេល Print) ===== */}
      <main className="print:hidden flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Hero Header */}
        <header className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 text-white rounded-3xl p-6 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-medium bg-white/15 border border-white/20 px-3 py-1 rounded-full mb-2">
                អ្នកគ្រប់គ្រងប្រព័ន្ធ៖ {ADMIN_NAME}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold">
                {activeTab === 'daily'
                  ? 'គ្រប់គ្រងវត្តមានប្រចាំថ្ងៃ'
                  : 'សង្ខេបវត្តមានប្រចាំខែ'}
              </h2>
              <p className="text-blue-100 text-sm mt-1">
                {activeTab === 'daily'
                  ? `អត្រាវត្តមានថ្ងៃ ${formatDateDMY(selectedDate)}៖ ${presentPercent}%`
                  : `${formatMonthLabel(selectedMonth)} — ចំនួនថ្ងៃបានចុះវត្តមាន៖ ${monthlyDates.length} ថ្ងៃ`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeTab === 'daily' ? (
                <div className="flex items-center gap-2 bg-white/15 border border-white/20 px-3.5 py-2 rounded-2xl">
                  <span className="text-sm font-medium">កាលបរិច្ឆេទ៖</span>
                  <div className="relative flex items-center bg-white text-slate-800 rounded-xl px-3 py-1.5 text-sm font-semibold min-w-[135px]">
                    <span>{formatDateDMY(selectedDate)}</span>
                    <span className="ml-auto pl-2">📅</span>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      onClick={(e) => e.currentTarget.showPicker?.()}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-white/15 border border-white/20 px-3.5 py-2 rounded-2xl">
                  <span className="text-sm font-medium">ជ្រើសខែ៖</span>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="bg-white text-slate-800 rounded-xl px-3 py-1.5 text-sm font-semibold focus:outline-none cursor-pointer"
                  />
                </div>
              )}

              <button
                onClick={loadFromSheets}
                disabled={isLoading || isSaving}
                className="bg-white text-indigo-700 hover:bg-blue-50 text-sm font-semibold px-4 py-2.5 rounded-2xl shadow-sm transition cursor-pointer"
              >
                {isLoading ? 'កំពុងទាញ...' : '↻ ទាញទិន្នន័យ'}
              </button>

              <button
                onClick={handlePrintA4}
                className="bg-amber-400 hover:bg-amber-300 text-slate-900 text-sm font-bold px-4 py-2.5 rounded-2xl shadow-sm transition cursor-pointer"
              >
                🖨️ បោះពុម្ព A4
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="mt-5 inline-flex bg-white/15 p-1 rounded-2xl border border-white/20">
            <button
              onClick={() => setActiveTab('daily')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'daily'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              📅 ចុះវត្តមានប្រចាំថ្ងៃ
            </button>
            <button
              onClick={() => setActiveTab('monthly')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'monthly'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              📊 សង្ខេបប្រចាំខែ
            </button>
          </div>
        </header>

        {/* Notice */}
        {notice && (
          <div
            className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
              notice.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : notice.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-sky-50 text-sky-800 border-sky-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* ===== ផ្ទាំងចុះវត្តមានប្រចាំថ្ងៃ ===== */}
        {activeTab === 'daily' ? (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
                <p className="text-sm text-slate-500">សិស្សសរុប</p>
                <p className="text-2xl font-bold text-slate-800 mt-1">
                  {totalCount} នាក់
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-200/70">
                <p className="text-sm text-emerald-700">វត្តមាន</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">
                  {summary.present} នាក់
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-rose-200/70">
                <p className="text-sm text-rose-700">អវត្តមាន</p>
                <p className="text-2xl font-bold text-rose-600 mt-1">
                  {summary.absent} នាក់
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-200/70">
                <p className="text-sm text-amber-700">ច្បាប់</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">
                  {summary.permission} នាក់
                </p>
              </div>
            </section>

            {/* បន្ថែមសិស្សថ្មី */}
            <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
              <h3 className="text-sm font-bold text-slate-800 mb-3">
                + បន្ថែមសិស្សថ្មី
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
                  className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <select
                  value={newGender}
                  onChange={(e) => setNewGender(e.target.value)}
                  className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
                >
                  <option value="ប្រុស">ប្រុស</option>
                  <option value="ស្រី">ស្រី</option>
                </select>
                <select
                  value={newGrade}
                  onChange={(e) => setNewGrade(e.target.value)}
                  className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
                >
                  <option value="ថ្នាក់ទី ៤">ថ្នាក់ទី ៤</option>
                  <option value="ថ្នាក់ទី ៥">ថ្នាក់ទី ៥</option>
                  <option value="ថ្នាក់ទី ៦">ថ្នាក់ទី ៦</option>
                </select>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="sm:col-span-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-4 py-2.5 text-sm cursor-pointer"
                >
                  + បន្ថែមសិស្ស
                </button>
              </form>
            </section>

            {/* តារាងប្រចាំថ្ងៃ */}
            <section className="bg-white rounded-3xl shadow-sm border border-slate-200/70 overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        onClick={() => setGradeFilter(g)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                          gradeFilter === g
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ស្វែងរកឈ្មោះសិស្ស..."
                    className="w-full lg:w-64 px-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    onClick={markAllPresent}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    ✓ វត្តមានទាំងអស់
                  </button>
                  <button
                    onClick={saveAttendanceToSheets}
                    disabled={isSaving}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    {isSaving
                      ? 'កំពុងរក្សាទុក...'
                      : '💾 រក្សាទុកទៅ Google Sheets'}
                  </button>
                  <button
                    onClick={exportDailyCSV}
                    className="bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    ↓ ទាញយក CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4 text-center w-14">ល.រ</th>
                      <th className="py-3.5 px-4">ឈ្មោះសិស្ស</th>
                      <th className="py-3.5 px-4">ភេទ</th>
                      <th className="py-3.5 px-4">ថ្នាក់</th>
                      <th className="py-3.5 px-4 text-center">
                        ស្ថានភាព ({formatDateDMY(selectedDate)})
                      </th>
                      <th className="py-3.5 px-4 text-right w-20">សកម្មភាព</th>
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
                            <td className="py-3.5 px-4 text-center text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center ${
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
                            <td className="py-3.5 px-4">{s.gender}</td>
                            <td className="py-3.5 px-4">{s.grade}</td>
                            <td className="py-3.5 px-4">
                              <div className="flex justify-center gap-1.5">
                                <button
                                  onClick={() => setStatus(s.id, 'present')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                                    st === 'present'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                  }`}
                                >
                                  វត្តមាន
                                </button>
                                <button
                                  onClick={() => setStatus(s.id, 'absent')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                                    st === 'absent'
                                      ? 'bg-rose-600 text-white border-rose-600'
                                      : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                                  }`}
                                >
                                  អវត្តមាន
                                </button>
                                <button
                                  onClick={() => setStatus(s.id, 'permission')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                                    st === 'permission'
                                      ? 'bg-amber-500 text-white border-amber-500'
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
                                className="text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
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
          </>
        ) : (
          /* ===== ផ្ទាំងសង្ខេបវត្តមានប្រចាំខែ ===== */
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
                <p className="text-sm text-slate-500">ថ្ងៃបានចុះវត្តមាន</p>
                <p className="text-2xl font-bold text-slate-800 mt-1">
                  {monthlyDates.length} ថ្ងៃ
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-200/70">
                <p className="text-sm text-emerald-700">សរុបដងវត្តមាន</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">
                  {monthlyTotals.present} ដង
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-rose-200/70">
                <p className="text-sm text-rose-700">សរុបដងអវត្តមាន</p>
                <p className="text-2xl font-bold text-rose-600 mt-1">
                  {monthlyTotals.absent} ដង
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-200/70">
                <p className="text-sm text-amber-700">សរុបដងច្បាប់</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">
                  {monthlyTotals.permission} ដង
                </p>
              </div>
            </section>

            <section className="bg-white rounded-3xl shadow-sm border border-slate-200/70 overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      onClick={() => setGradeFilter(g)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                        gradeFilter === g
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handlePrintA4}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    🖨️ បោះពុម្ពរបាយការណ៍ A4
                  </button>
                  <button
                    onClick={exportMonthlyCSV}
                    className="bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    ↓ ទាញយក CSV ប្រចាំខែ
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4 text-center w-14">ល.រ</th>
                      <th className="py-3.5 px-4">ឈ្មោះសិស្ស</th>
                      <th className="py-3.5 px-4">ភេទ</th>
                      <th className="py-3.5 px-4">ថ្នាក់</th>
                      <th className="py-3.5 px-4 text-center text-emerald-700">
                        វត្តមាន
                      </th>
                      <th className="py-3.5 px-4 text-center text-rose-700">
                        អវត្តមាន
                      </th>
                      <th className="py-3.5 px-4 text-center text-amber-700">
                        ច្បាប់
                      </th>
                      <th className="py-3.5 px-4 text-center">សរុប</th>
                      <th className="py-3.5 px-4 text-center">អត្រាវត្តមាន</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthlySummaryRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="py-10 text-center text-slate-400"
                        >
                          មិនមានទិន្នន័យសិស្សទេ
                        </td>
                      </tr>
                    ) : (
                      monthlySummaryRows.map((r, idx) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 text-center text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            {r.name}
                          </td>
                          <td className="py-3.5 px-4">{r.gender}</td>
                          <td className="py-3.5 px-4">{r.grade}</td>
                          <td className="py-3.5 px-4 text-center font-bold text-emerald-600">
                            {r.present}
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-rose-600">
                            {r.absent}
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-amber-600">
                            {r.permission}
                          </td>
                          <td className="py-3.5 px-4 text-center font-semibold">
                            {r.total}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                r.rate >= 80
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : r.rate >= 50
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {r.rate}%
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {/* ===== ទម្រង់របាយការណ៍បោះពុម្ព A4 (បង្ហាញតែពេល Print ប៉ុណ្ណោះ) ===== */}
      <section className="hidden print:block bg-white text-black p-2 font-serif text-[13px] leading-relaxed">
        {/* ក្បាលរដ្ឋបាល */}
        <div className="text-center font-bold leading-snug mb-2">
          <p className="text-[15px]">ព្រះរាជាណាចក្រកម្ពុជា</p>
          <p className="text-[14px]">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
          <p className="text-xs tracking-widest mt-0.5">***</p>
        </div>

        <div className="mb-4 font-bold text-[13px] leading-snug">
          <p>សាលាបឋមសិក្សាសម្តេចព្រះរាជអគ្គមហេសី</p>
          <p className="pl-12">នរោត្តមមុនីនាថសីហនុ</p>
        </div>

        <div className="text-center mb-4">
          <h2 className="text-[16px] font-bold">
            {activeTab === 'daily'
              ? 'របាយការណ៍វត្តមានសិស្សប្រចាំថ្ងៃ'
              : 'របាយការណ៍សង្ខេបវត្តមានសិស្សប្រចាំខែ'}
          </h2>
          <p className="text-[13px] mt-0.5">
            ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ ({gradeFilter}) —{' '}
            {activeTab === 'daily'
              ? `កាលបរិច្ឆេទ៖ ${formatDateDMY(selectedDate)}`
              : formatMonthLabel(selectedMonth)}
          </p>
        </div>

        {/* តារាង A4 */}
        {activeTab === 'daily' ? (
          <>
            <table className="w-full border-collapse border border-black text-[12px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black py-1.5 px-2 w-10">ល.រ</th>
                  <th className="border border-black py-1.5 px-2 text-left">
                    ឈ្មោះសិស្ស
                  </th>
                  <th className="border border-black py-1.5 px-2 w-16">ភេទ</th>
                  <th className="border border-black py-1.5 px-2 w-24">
                    ថ្នាក់
                  </th>
                  <th className="border border-black py-1.5 px-2 w-28">
                    ស្ថានភាព
                  </th>
                  <th className="border border-black py-1.5 px-2 w-32">
                    ផ្សេងៗ
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s, idx) => (
                  <tr key={s.id}>
                    <td className="border border-black py-1 px-2 text-center">
                      {idx + 1}
                    </td>
                    <td className="border border-black py-1 px-2">{s.name}</td>
                    <td className="border border-black py-1 px-2 text-center">
                      {s.gender}
                    </td>
                    <td className="border border-black py-1 px-2 text-center">
                      {s.grade}
                    </td>
                    <td className="border border-black py-1 px-2 text-center font-semibold">
                      {statusTextKh[dayRecord[s.id]] || 'មិនទាន់ចុះ'}
                    </td>
                    <td className="border border-black py-1 px-2" />
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[12px] font-semibold">
              សរុប៖ {totalCount} នាក់ — វត្តមាន៖ {summary.present} នាក់ |
              អវត្តមាន៖ {summary.absent} នាក់ | ច្បាប់៖ {summary.permission} នាក់
            </p>
          </>
        ) : (
          <>
            <table className="w-full border-collapse border border-black text-[12px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black py-1.5 px-2 w-10">ល.រ</th>
                  <th className="border border-black py-1.5 px-2 text-left">
                    ឈ្មោះសិស្ស
                  </th>
                  <th className="border border-black py-1.5 px-2 w-14">ភេទ</th>
                  <th className="border border-black py-1.5 px-2 w-24">
                    ថ្នាក់
                  </th>
                  <th className="border border-black py-1.5 px-2 w-16">
                    វត្តមាន
                  </th>
                  <th className="border border-black py-1.5 px-2 w-16">
                    អវត្តមាន
                  </th>
                  <th className="border border-black py-1.5 px-2 w-16">
                    ច្បាប់
                  </th>
                  <th className="border border-black py-1.5 px-2 w-14">សរុប</th>
                  <th className="border border-black py-1.5 px-2 w-20">
                    អត្រា (%)
                  </th>
                </tr>
              </thead>
              <tbody>
                {monthlySummaryRows.map((r, idx) => (
                  <tr key={r.id}>
                    <td className="border border-black py-1 px-2 text-center">
                      {idx + 1}
                    </td>
                    <td className="border border-black py-1 px-2">{r.name}</td>
                    <td className="border border-black py-1 px-2 text-center">
                      {r.gender}
                    </td>
                    <td className="border border-black py-1 px-2 text-center">
                      {r.grade}
                    </td>
                    <td className="border border-black py-1 px-2 text-center">
                      {r.present}
                    </td>
                    <td className="border border-black py-1 px-2 text-center">
                      {r.absent}
                    </td>
                    <td className="border border-black py-1 px-2 text-center">
                      {r.permission}
                    </td>
                    <td className="border border-black py-1 px-2 text-center font-semibold">
                      {r.total}
                    </td>
                    <td className="border border-black py-1 px-2 text-center font-semibold">
                      {r.rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[12px] font-semibold">
              ចំនួនថ្ងៃបានចុះវត្តមានសរុបក្នុងខែ៖ {monthlyDates.length} ថ្ងៃ |
              សរុបដងវត្តមាន៖ {monthlyTotals.present} | អវត្តមាន៖{' '}
              {monthlyTotals.absent} | ច្បាប់៖ {monthlyTotals.permission}
            </p>
          </>
        )}

        {/* ហត្ថលេខា */}
        <div className="mt-10 grid grid-cols-2 text-center text-[13px]">
          <div className="pt-8">
            <p className="font-bold">បានឃើញ និង ឯកភាព</p>
            <p className="font-bold mt-1">នាយកសាលា</p>
          </div>
          <div>
            <p>
              ថ្ងៃទី....... ខែ............. ឆ្នាំ........... ព.ស. ២៥......
            </p>
            <p className="mt-0.5">
              ត្រូវនឹងថ្ងៃទី {formatDateDMY(getTodayISO())}
            </p>
            <p className="font-bold mt-1">អ្នករៀបចំរបាយការណ៍</p>
            <p className="font-bold mt-14">{ADMIN_NAME}</p>
          </div>
        </div>
      </section>

      {/* Footer (លាក់ពេល Print) */}
      <footer className="print:hidden py-4 text-center text-xs text-slate-500 border-t border-slate-200/70 bg-white/60">
        ប្រព័ន្ធចុះវត្តមានសិស្ស — ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ | អ្នកគ្រប់គ្រងប្រព័ន្ធ៖{' '}
        <span className="font-semibold text-slate-700">{ADMIN_NAME}</span>
      </footer>
    </div>
  )
}