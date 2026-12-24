"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { listarRetiros, retirarABanco, type Retiro } from "@/lib/actions/retiros"

const CLASE_INPUT =
  "w-full h-[48px] rounded-2xl border-2 border-[#f0eaf6] bg-[#faf8fc] px-4 text-gray-900 text-[15px] focus:border-[#681984] focus:outline-none"

const ESTADOS: Record<Retiro["state"], string> = {
  requested: "Solicitado",
  approved: "Por transferir",
  paid: "Transferido",
  rejected: "Rechazado (saldo devuelto)",
}

const soles = (n: number) => new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(n)

export default function RetirarPage() {
  const [retiros, setRetiros] = useState<Retiro[]>([])
  const [monto, setMonto] = useState("")
  const [banco, setBanco] = useState("")
  const [cuenta, setCuenta] = useState("")
  const [pin, setPin] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [aviso, setAviso] = useState("")

  useEffect(() => {
    listarRetiros().then(setRetiros)
  }, [])

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setAviso("")
    setLoading(true)
    const res = await retirarABanco({ amount: Number(monto.replace(",", ".")), banco, cuenta, pin })
    setLoading(false)
    setPin("")
    setRetiros(await listarRetiros())
    if (!res.success) return setError(res.error || "No se pudo pedir el retiro")
    setMonto("")
    setAviso("Retiro pedido. El monto queda retenido hasta que tesorería haga la transferencia.")
  }

  const campo = (id: string, texto: string, valor: string, cambiar: (v: string) => void, extra = {}) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[11px] font-bold text-[#4a1862]/70 uppercase ml-1">{texto}</label>
      <input id={id} value={valor} onChange={(e) => cambiar(e.target.value)} className={CLASE_INPUT} {...extra} />
    </div>
  )

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 sm:p-4">
      <div className="w-full h-[100dvh] sm:h-[844px] max-w-[390px] bg-white sm:rounded-[3rem] overflow-y-auto relative flex flex-col font-sans border-4 border-slate-800 sm:border-[#333]">
        <div className="flex items-center gap-3 p-6 pb-2">
          <Link href="/home" aria-label="Volver" className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
            <ArrowLeft size={20} className="text-gray-700" />
          </Link>
          <h1 className="text-gray-900 font-bold text-[20px]">Retirar a mi banco</h1>
        </div>

        <form onSubmit={enviar} className="flex flex-col gap-3 px-6 py-3" noValidate>
          {campo("monto", "Monto (S/)", monto, setMonto, { inputMode: "decimal" })}
          {campo("banco", "Banco", banco, setBanco, { maxLength: 60 })}
          {campo("cuenta", "Cuenta o CCI", cuenta, setCuenta, { inputMode: "numeric", maxLength: 30 })}
          {campo("pin", "Tu clave", pin, (v) => setPin(v.replace(/\D/g, "")), {
            type: "password", inputMode: "numeric", autoComplete: "off", maxLength: 6,
          })}
          {error && <p role="alert" className="text-red-500 text-[13px] text-center">{error}</p>}
          {aviso && <p role="status" className="text-[#007d77] text-[13px] text-center">{aviso}</p>}
          <button type="submit" disabled={loading} className="h-[52px] w-full bg-[#681984] text-white font-bold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-60">
            {loading ? <><Loader2 size={18} className="animate-spin" /> Enviando...</> : "Pedir retiro"}
          </button>
        </form>

        <div className="px-6 pb-8">
          <h2 className="text-gray-900 font-bold text-[14px] mt-2 mb-2">Mis retiros</h2>
          {retiros.length === 0 && <p className="text-gray-400 text-[13px]">Aún no tienes retiros.</p>}
          {retiros.map((r) => (
            <div key={r.id} className="flex justify-between border-b border-gray-100 py-2 text-[13px]">
              <span className="text-gray-700">{soles(r.amount)} · {r.bank_name} {r.bank_account}</span>
              <span className="text-gray-500">{ESTADOS[r.state]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
