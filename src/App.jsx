import { useCallback, useEffect, useState } from 'react'

// 👇 ជំនួស URL នេះដោយ Web app URL ពី Google Apps Script របស់អ្នក
const API_URL = 'https://script.google.com/macros/s/AKfycbz4ZvSayOE_dtnd1gmL1wVJ28eJW99gKB8b5a8xpD6iFvzMD1KCq8-vdT6n1nJ7bCJkkQ/exec'

const STORAGE_KEY_STUDENTS = 'ct_club_students_v1'
const STORAGE_KEY_RECORDS = 'ct_club_attendance_v1'

const DEFAULT_STUDENTS = [
  { id: '1', name: 'សុខ ដារ៉ា', gender: 'ប្រុស', grade: 'ថ្នាក់ទី ៤' },
  { id: '2', name: 'ចាន់ ស្រីនី', gender: 'ស្រី', grade: 'ថ្នាក់ទី ៤' },
  { id: '3', name: 'វណ្ណ វិសាល', gender: 'ប្រុស', grade: 'ថ្នាក់ទី ៥' },
  { id: '4', name: 'កែវ ម៉ាលី', gender: 'ស្រី', grade: 'ថ្នាក់ទី ៥' },
  { id: '5', name: 'រតនា សុភ័ក្រ', gender: 'ប្រុស', grade: 'ថ្នាក់ទី ៦' },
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

export default function App() {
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
  const [newName, setNewName] = useState('')
  const [newGender, setNewGender] = useState('ប្រុស')
  const [newGrade, setNewGrade] = useState('ថ្នាក់ទី ៤')

  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [notice, setNotice] = useState(null) // { type: 'success' | 'error' | 'info', text: string }

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text })
    window.clearTimeout(window.__noticeTimer)
    window.__noticeTimer = window.setTimeout(() => {
      setNotice(null)
    }, 4000)
  }, [])

  // រក្សាទុកបម្រុងក្នុង localStorage ជានិច្ច
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(students))
  }, [students])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records))
  }, [records])

  // ទាញទិន្នន័យពី Google Sheets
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
      setRecords(data.records && typeof data.records === 'object' ? data.records : {})
      showNotice('success', 'បានទាញទិន្នន័យថ្មីពី Google Sheets រួចរាល់!')
    } catch (err) {
      console.error(err)
      showNotice('error', 'មិនអាចភ្ជាប់ទៅ Google Sheets បានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ឬ URL។')
    } finally {
      setIsLoading(false)
    }
  }, [showNotice])

  useEffect(() => {
    loadFromSheets()
  }, [loadFromSheets])

  const dayRecord = records[selectedDate] || {}

  const filteredStudents =
    gradeFilter === 'ទាំងអស់'
      ? students
      : students.filter((s) => s.grade === gradeFilter)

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

  // បន្ថែមសិស្សថ្មី + Sync ទៅ Google Sheets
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
      showNotice('error', 'បន្ថែមក្នុងម៉ាស៊ីនរួច តែផ្ញើទៅ Google Sheets មិនបានសម្រេចទេ។')
    } finally {
      setIsSaving(false)
    }
  }

  // លុបសិស្ស + Sync ទៅ Google Sheets
  const removeStudent = async (student) => {
    if (!window.confirm(`តើអ្នកពិតជាចង់លុបឈ្មោះ «${student.name}» មែនទេ?`)) return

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
      showNotice('success', `បានលុប «${student.name}» ចេញពី Google Sheets រួចរាល់!`)
    } catch (err) {
      console.error(err)
      showNotice('error', 'លុបក្នុងម៉ាស៊ីនរួច តែលុបនៅលើ Google Sheets មិនបានសម្រេចទេ។')
    } finally {
      setIsSaving(false)
    }
  }

  // រក្សាទុកវត្តមានប្រចាំថ្ងៃទៅ Google Sheets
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
      showNotice('error', 'រក្សាទុកទៅ Google Sheets មិនបានសម្រេចទេ។ សូមសាកល្បងម្តងទៀត។')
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
    const header = ['កាលបរិច្ឆេទ', 'ល.រ', 'ឈ្មោះសិស្ស', 'ភេទ', 'ថ្នាក់', 'ស្ថានភាព']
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

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <header className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-2xl p-6 shadow-md">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">ប្រព័ន្ធចុះវត្តមានសិស្ស</h1>
              <p className="text-indigo-100 mt-1">ក្លឹបអប់រំការគិតបែបកុំព្យូទ័រ</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 bg-white/15 px-4 py-2 rounded-xl">
                <span className="text-sm font-medium">កាលបរិច្ឆេទ៖</span>
                <div className="relative flex items-center justify-between bg-white text-slate-800 rounded-lg px-3 py-1.5 text-sm font-medium min-w-[140px] shadow-sm">
                  <span>{formatDateDMY(selectedDate)}</span>
                  <span className="ml-2 text-slate-500">📅</span>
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
                className="bg-white/20 hover:bg-white/30 disabled:opacity-60 text-white text-sm font-medium px-3.5 py-2.5 rounded-xl transition cursor-pointer"
              >
                {isLoading ? 'កំពុងទាញ...' : '↻ ទាញទិន្នន័យ'}
              </button>
            </div>
          </div>
        </header>

        {/* Status Notification Banner */}
        {notice && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium border ${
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

        {/* Summary Cards */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <p className="text-sm text-slate-500">សិស្សសរុប</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {filteredStudents.length} នាក់
            </p>
          </div>
          <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
            <p className="text-sm text-emerald-700">វត្តមាន</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              {summary.present} នាក់
            </p>
          </div>
          <div className="bg-rose-50 rounded-xl p-4 border border-rose-100">
            <p className="text-sm text-rose-700">អវត្តមាន</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">
              {summary.absent} នាក់
            </p>
          </div>
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
            <p className="text-sm text-amber-700">ច្បាប់</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">
              {summary.permission} នាក់
            </p>
          </div>
        </section>

        {/* Add Student Form */}
        <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-base font-semibold text-slate-800 mb-3">
            បន្ថែមសិស្សថ្មី
          </h2>
          <form
            onSubmit={addStudent}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              type="text"
              placeholder="ឈ្មោះសិស្ស..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <select
              value={newGender}
              onChange={(e) => setNewGender(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ប្រុស">ប្រុស</option>
              <option value="ស្រី">ស្រី</option>
            </select>
            <select
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ថ្នាក់ទី ៤">ថ្នាក់ទី ៤</option>
              <option value="ថ្នាក់ទី ៥">ថ្នាក់ទី ៥</option>
              <option value="ថ្នាក់ទី ៦">ថ្នាក់ទី ៦</option>
            </select>
            <button
              type="submit"
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium rounded-lg px-4 py-2 text-sm transition cursor-pointer"
            >
              + បន្ថែមសិស្ស
            </button>
          </form>
        </section>

        {/* Attendance Table */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {GRADES.map((g) => (
                <button
                  key={g}
                  onClick={() => setGradeFilter(g)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                    gradeFilter === g
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={markAllPresent}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                វត្តមានទាំងអស់
              </button>
              <button
                onClick={saveAttendanceToSheets}
                disabled={isSaving}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg transition cursor-pointer"
              >
                {isSaving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកទៅ Google Sheets'}
              </button>
              <button
                onClick={exportCSV}
                className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                ទាញយក CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold w-14">ល.រ</th>
                  <th className="py-3 px-4 font-semibold">ឈ្មោះសិស្ស</th>
                  <th className="py-3 px-4 font-semibold">ភេទ</th>
                  <th className="py-3 px-4 font-semibold">ថ្នាក់</th>
                  <th className="py-3 px-4 font-semibold text-center">
                    ស្ថានភាព ({formatDateDMY(selectedDate)})
                  </th>
                  <th className="py-3 px-4 font-semibold text-right w-20">
                    សកម្មភាព
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-slate-400"
                    >
                      មិនមានទិន្នន័យសិស្សទេ
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s, idx) => {
                    const st = dayRecord[s.id]
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {s.name}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{s.gender}</td>
                        <td className="py-3 px-4 text-slate-600">{s.grade}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setStatus(s.id, 'present')}
                              className={`px-3 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${
                                st === 'present'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                              }`}
                            >
                              វត្តមាន
                            </button>
                            <button
                              onClick={() => setStatus(s.id, 'absent')}
                              className={`px-3 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${
                                st === 'absent'
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                              }`}
                            >
                              អវត្តមាន
                            </button>
                            <button
                              onClick={() => setStatus(s.id, 'permission')}
                              className={`px-3 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${
                                st === 'permission'
                                  ? 'bg-amber-500 text-white border-amber-500'
                                  : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'
                              }`}
                            >
                              ច្បាប់
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => removeStudent(s)}
                            disabled={isSaving}
                            className="text-rose-600 hover:text-rose-800 disabled:opacity-50 text-xs font-medium cursor-pointer"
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
      </div>
    </div>
  )
}