"use server"

import { fetchFromOdoo } from "../api"
import { getAuthToken } from "./auth"

/** Retiro de la billetera a la cuenta bancaria del usuario. Tesorería lo aprueba y transfiere. */
export interface Retiro {
  id: number
  date: string
  amount: number
  state: "requested" | "approved" | "paid" | "rejected"
  bank_name: string
  bank_account: string
}

export async function listarRetiros(): Promise<Retiro[]> {
  const token = await getAuthToken()
  if (!token) return []
  try {
    const { result } = await fetchFromOdoo("/api/wallet/withdrawals", {
      method: "POST",
      body: JSON.stringify({ params: {} }),
      token,
    })
    return result?.success && Array.isArray(result.withdrawals) ? result.withdrawals : []
  } catch {
    return []
  }
}

export async function retirarABanco(params: {
  amount: number
  banco: string
  cuenta: string
  pin: string
}): Promise<{ success: boolean; error?: string }> {
  const token = await getAuthToken()
  if (!token) return { success: false, error: "Inicia sesión de nuevo." }
  const centavos = Math.round(params.amount * 100)
  if (!Number.isFinite(params.amount) || centavos <= 0 || Math.abs(params.amount * 100 - centavos) > 1e-6) {
    return { success: false, error: "Ingresa un monto válido (hasta 2 decimales)." }
  }
  const banco = params.banco.trim()
  const cuenta = params.cuenta.replace(/[\s-]/g, "")
  if (!banco) return { success: false, error: "Indica tu banco." }
  if (!/^\d{8,20}$/.test(cuenta)) return { success: false, error: "La cuenta o CCI lleva de 8 a 20 dígitos." }
  if (!/^\d{4,6}$/.test(params.pin)) return { success: false, error: "Ingresa tu clave (4 a 6 dígitos)." }
  try {
    const { result } = await fetchFromOdoo("/api/wallet/withdrawal", {
      method: "POST",
      body: JSON.stringify({
        params: { amount: centavos / 100, bank_name: banco, bank_account: cuenta, pin: params.pin },
      }),
      token,
    })
    if (result?.success) return { success: true }
    return { success: false, error: result?.error || "No se pudo pedir el retiro" }
  } catch {
    // Resultado incierto: que revise la lista antes de repetir, para no pedirlo dos veces.
    return { success: false, error: "Se perdió la conexión. Revisa la lista de retiros antes de volver a intentar." }
  }
}
