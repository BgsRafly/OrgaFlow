import { Suspense } from 'react'
import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'

async function TodosList() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: todos, error } = await supabase.from('todos').select()

  if (error) {
    return <p>Koneksi masuk, tapi query error: {error.message}</p>
  }

  if (!todos || todos.length === 0) {
    return (
      <p>
        Koneksi berhasil! Data di tabel todos masih kosong (atau belum ada
        policy SELECT di RLS).
      </p>
    )
  }

  return (
    <ul>
      {todos.map((todo) => (
        <li key={todo.id}>{todo.name}</li>
      ))}
    </ul>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<p>Memuat data...</p>}>
      <TodosList />
    </Suspense>
  )
}