import { useEffect, useRef } from 'react';

import { FaRegStopCircle, FaPlay } from "react-icons/fa";
import { BsFillKeyboardFill } from "react-icons/bs";
import { MdError } from "react-icons/md";

import { playKeySound } from '../sound/keysounds.jsx';
import { useGameClock } from '../hooks/useGameClock.jsx';

import "../../App.css"

function TextMode({ finalScreen, setFinalScreen, setShowFinalScreen,
                    phrase, setPhrase, numberLetter, setNumberLetter, phraseRandom,
                    resetGame, settings, timer, gameState, setGameState, setNotification } ) {

    // Estadísticas de la partida en curso
    const statsRef = useRef([])

    // Función para disparar notificación
    const triggerNotification = (config) => {
        setNotification(config)
    }

    // Método para finalizar el juego
    const finishGame = () => {
        const finalTime = stop()
        if (finalTime === null) return

        setGameState(false)

        const stats = [...statsRef.current]

        // Se guarda el progreso de la frase actual
        if (phraseRandom && phrase.length > 0) {
            let correct = 0
            let wrong = 0

            phrase.split("").forEach((char, index) => {
                if (phraseRandom[index] === char) correct++
                else wrong++
            })

            stats.push({
                letterCorrect: correct,
                letterWrong: wrong,
                correctPhrase: phrase === phraseRandom,
                phrase: phraseRandom
            })
        }

        if (calculateStats(stats, finalTime) && settings.enableFinalScreen) {
            setFinalScreen(stats)
            setShowFinalScreen(true)
        }

        statsRef.current = []
        setPhrase("")
        setNumberLetter(0)
    }

    const { timeLeft, start, stop } = useGameClock(finishGame)

    const startCountdown = (seconds) => {
        statsRef.current = []
        setGameState(true)
        start(seconds)
    }

    // Calcula las estadísticas
    const calculateStats = (stats, finalTime) => {
        let wpmBruto = 0
        let wpmNeto = 0
        let correctLetters = 0
        let incorrectLetters = 0

        stats.forEach(stat => {
            correctLetters += stat.letterCorrect
            incorrectLetters += stat.letterWrong
        })

        wpmBruto = Math.round(((correctLetters + incorrectLetters) / 5) / (finalTime / 60))
        wpmNeto = Math.round(((correctLetters - incorrectLetters) / 5) / (finalTime / 60))

        stats.time = Math.round(finalTime)
        stats.wpmBruto = wpmBruto
        stats.wpmNeto = wpmNeto

        if (correctLetters === 0) {
            triggerNotification({
                message: `Se requiere completar una palabra y acertar alguna letra`,
                icon: <MdError />,
                backgroundColor: "#fd0a0aff",
                textColor: "#fff",
                duration: 2500,
                width: "550px",
                position: "top-center"
            })
            return false
        } else if (finalTime <= 5) {
            triggerNotification({
                message: `Debe pasar más de 5 segundos para contar`,
                icon: <MdError />,
                backgroundColor: "#fd0a0aff",
                textColor: "#fff",
                duration: 2500,
                width: "550px",
                position: "top-center"
            })
            return false
        } else if (incorrectLetters >= correctLetters) {
            triggerNotification({
                message: `Debes tener más letras correctas que incorrectas ${incorrectLetters}x - ${correctLetters}✓`,
                icon: <MdError />,
                backgroundColor: "#fd0a0aff",
                textColor: "#fff",
                duration: 4000,
                width: "550px",
                position: "top-center"
            })
            return false
        }

        // Mostrar notificación al terminar el juego
        triggerNotification({
            message: `Juego terminado! WPM: ${wpmNeto} - (${correctLetters}/${correctLetters + incorrectLetters}) letras acertadas.`,
            icon: <BsFillKeyboardFill />,
            backgroundColor: "#12a0ff",
            textColor: "#fff",
            duration: 5000,
            width: "550px",
            position: "top-center"
        })

        console.log("Estadísticas validas.", stats)

        return true
    }

    // Gestión de input
    useEffect(() => {
        function handleKeyDown(event) {
            if (finalScreen) return

            // Gestión de escritura o borrado de caracteres
            if (event.key == "Backspace") {
                if (phrase.length > 0) {
                    setPhrase(prev => prev.substring(0, prev.length - 1))
                    setNumberLetter(prev => prev - 1)

                    if (settings.sonidoEscribir) playKeySound()
                }
            } else {
                // Filtramos que es una letra o signo permitido
                if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ ,.!?;]$/.test(event.key)) {
                    if (!gameState) startCountdown(timer)

                    setPhrase(prev => prev + event.key)
                    setNumberLetter(prev => prev + 1)

                    if (settings.sonidoEscribir) playKeySound()
                }
            }

            // Parar el juego
            if (event.key === "Escape" || event.keyCode === 27) {
                event.preventDefault()
                finishGame()
            }
        }
        
        window.addEventListener('keydown', handleKeyDown)
        
        // Limpieza cuando se desmonta
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
        };
    })
    
    // Sumar estadísticas al completar una frase
    useEffect(() => {
        if (numberLetter === phraseRandom.length && phraseRandom) {
            let correct = 0
            let wrong = 0

            phrase.split("").forEach((char, index) => {
                if (phraseRandom[index] === char) correct++
                else wrong++
            })

            let newStats = {
                letterCorrect: correct,
                letterWrong: wrong,
                correctPhrase: phrase === phraseRandom,
                phrase: phraseRandom
            }

            statsRef.current.push(newStats)

            // Pide nueva frase y resetea input
            resetGame()
        }
    }, [numberLetter, phrase, phraseRandom, resetGame])

    let globalCharIndex = 0

    return (
        <>
            <span>{timer === -1 ? `Modo infinito - Tiempo: ${timeLeft}`
                    : timeLeft != 0
                        ? timeLeft
                        : timer}</span>

            <div className="game">
                {
                    phraseRandom.split(" ").map((word, wordIndex, wordArray) => {
                        return (
                            <div key={wordIndex}>
                                {word.split("").map((char, charIndex) => {
                                    const currentIndex = globalCharIndex
                                    
                                    const isCorrect = phrase[currentIndex] === char
                                    const style = {
                                        color: isCorrect
                                        ? "green" : phrase[currentIndex]
                                        ? "red"
                                        : "gray",
                                    }

                                    const withCursor = currentIndex === numberLetter
                                    
                                    globalCharIndex++
                                    
                                    return (
                                        <span key={charIndex} style={style}>
                                            {(settings.cursor && withCursor) &&
                                                (<span className="cursor"
                                                    style={{
                                                         "--cursor-color": settings.cursorColor || "#007acc",
                                                        }}>
                                                </span>)
                                            }
                                            {char}
                                        </span>
                                    )
                                })}
                                {wordIndex < wordArray.length - 1 && (
                                    <span key={`space-${wordIndex}`}> </span>
                                )}
                                { globalCharIndex++ && null }
                            </div>
                        )
                    })
                }
            </div>
            <div className="buttons oneword">
                {
                    gameState === true
                    ? (
                        <button className="stopButton"
                                onClick={(e) => {
                                    e.currentTarget.blur()
                                    finishGame()
                                }}
                                tabIndex="-1">
                            <FaRegStopCircle className="icon"/>
                            <span className="text">Stop</span>
                        </button>)
                    : (
                        <button className="playButton"
                                tabIndex="-1">
                            <FaPlay className="icon"/>
                            <span className="text">Escribe para jugar</span>
                        </button>)
                }
            </div>
        </>
    )
}

export default TextMode