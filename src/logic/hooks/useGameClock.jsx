import { useEffect, useRef, useState } from "react";

// Reloj de partida. seconds > 0: cuenta atrás; en otro caso cuenta hacia arriba.
// onExpire se llama cuando se agota la cuenta atrás.
export function useGameClock(onExpire) {
    const [ timeLeft, setTimeLeft ] = useState(0)
    const intervalRef = useRef(null)
    const startRef = useRef(null)
    const limitRef = useRef(0)

    // El intervalo debe llamar siempre a la versión más reciente de onExpire
    const onExpireRef = useRef(onExpire)
    useEffect(() => { onExpireRef.current = onExpire })

    const clear = () => {
        clearInterval(intervalRef.current)
        intervalRef.current = null
    }

    const start = (seconds) => {
        clear()
        startRef.current = Date.now()
        limitRef.current = seconds > 0 ? seconds : 0
        setTimeLeft(limitRef.current)

        intervalRef.current = setInterval(() => {
            const elapsed = Math.floor((Date.now() - startRef.current) / 1000)
            const limit = limitRef.current

            if (!limit) setTimeLeft(elapsed)
            else if (elapsed < limit) setTimeLeft(limit - elapsed)
            else onExpireRef.current()
        }, 200)
    }

    // Para el reloj y devuelve los segundos jugados (null si no estaba en marcha)
    const stop = () => {
        if (startRef.current === null) return null

        let elapsed = (Date.now() - startRef.current) / 1000
        if (limitRef.current) elapsed = Math.min(elapsed, limitRef.current)

        clear()
        startRef.current = null
        setTimeLeft(0)

        return elapsed
    }

    // Limpiar al desmontar
    useEffect(() => clear, [])

    return { timeLeft, start, stop }
}
