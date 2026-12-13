import { useEffect, useState, useCallback, useRef } from 'react';

import { FaRegStopCircle, FaPlay } from "react-icons/fa";
import { BsFillKeyboardFill } from "react-icons/bs";
import { MdError } from "react-icons/md";

import { playKeySound } from '../sound/keysounds.jsx';
import { useGameClock } from '../hooks/useGameClock.jsx';
import { useRandomWord } from '../hooks/usePhrases.jsx';

import "../../styles/Gamemodes.css"

function OneWord({ finalScreen, setFinalScreen, setShowFinalScreen,
                   setNumberLetter, timer, settings, gameState,
                   setGameState, setNotification} ) {
    // Variables de texto
    const { word, getWord } = useRandomWord()
    const [ written, setWritten ] = useState("")
    
    // Estadísticas de la partida en curso
    const statsRef = useRef([])

    // Función para disparar notificación
    const triggerNotification = (config) => {
        setNotification(config);
    }

    // Reiniciar el juego
    const resetGame = useCallback(() => {
        getWord()
        setWritten("")
        setNumberLetter(0)
    }, [getWord, setNumberLetter])

    // Método para finalizar el juego
    const finishGame = () => {
        const finalTime = stop()
        if (finalTime === null) return

        setGameState(false)

        const stats = [...statsRef.current]

        // Se guarda el progreso de la palabra actual
        if (written.length > 0) {
            const correct = written.split("").filter((letter, index) => letter === word[index]).length

            stats.push({
                letterCorrect: correct,
                letterWrong: written.length - correct,
                correctWord: written === word,
                word: word
            })
        }

        if (calculateStats(stats, finalTime) && settings.enableFinalScreen) {
            setFinalScreen(stats)
            setShowFinalScreen(true)
        }

        statsRef.current = []
        setWritten("")
        setNumberLetter(0)
        getWord()
    }

    const { timeLeft, start, stop } = useGameClock(finishGame)

    const startCountdown = (seconds) => {
        statsRef.current = []
        setGameState(true)
        start(seconds)
    }

    // Calcular las estadísticas
    const calculateStats = (stats, time) => {
        let wpmBruto = 0
        let wpmNeto = 0
        let correctLetters = 0
        let incorrectLetters = 0

        stats.forEach(stat => {
            correctLetters += stat.letterCorrect
            incorrectLetters += stat.letterWrong
        })

        wpmBruto = Math.round(((correctLetters + incorrectLetters) / 5) / (time / 60))
        wpmNeto = Math.round(((correctLetters - incorrectLetters) / 5) / (time / 60))

        stats.time = Math.round(time)
        stats.wpmBruto = wpmBruto
        stats.wpmNeto = wpmNeto

        if (correctLetters === 0) {
            triggerNotification({
                message: `Se requiere completar una palabra y acertar alguna letra`,
                icon: <MdError />,
                backgroundColor: "#fd0a0aff",
                textColor: "#fff",
                duration: 4000,
                width: "550px",
                position: "top-center"
            })
            return false
        } else if (time <= 5) {
            triggerNotification({
                message: `Debe pasar más de 5 segundos para contar`,
                icon: <MdError />,
                backgroundColor: "#fd0a0aff",
                textColor: "#fff",
                duration: 4000,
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
                duration: 2500,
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
                if (word.length > 0) {
                    setWritten(prev => prev.substring(0, prev.length - 1))
                    setNumberLetter(prev => prev - 1)

                    if (settings.sonidoEscribir) playKeySound()
                }
            } else {
                // Filtramos que es una letra o signo permitido
                if (/^[a-zA-ZáéíóúÁÉÍÓÚñÑ ,.!?;]$/.test(event.key)) {
                    // Si no está iniciado se inicia el juego
                    if (!gameState && timer != -2) startCountdown(timer)

                    setWritten(prev => prev + event.key)
                    setNumberLetter(prev => prev + 1)

                    if (settings.sonidoEscribir) playKeySound()
                }
            }

            // Controlar el reinicio del juego
            if (event.key.toLowerCase() === "escape" || event.keyCode === 27) {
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

    // Control al terminar la palabra
    useEffect(() => {
        if (word && word.length === written.length) {
            let index = 0

            let correct = 0
            let wrong = 0
            let wordCorrect = false
            
            written.split("").forEach(letter => {
                if (letter === word[index])
                    correct++
                else
                    wrong++

                index++
            })

            if (wrong == 0) wordCorrect = true

            if (gameState) {
                // Se suma a las estadísticas totales
                let newStats = {
                    letterCorrect: correct,
                    letterWrong: wrong,
                    correctWord: wordCorrect,
                    word: word
                }

                statsRef.current.push(newStats)
            }

            resetGame()
        }
    }, [written, word, resetGame])
    
    let letterIndex = 0;

    return (
        <>
            <span>{timer === -1
                    ? `Modo infinito - Tiempo: ${timeLeft}`
                    : timer === -2
                        ? "\u00A0"
                        : timeLeft != 0
                            ? timeLeft
                            : timer}</span>

            <div className="game">
                { word &&
                    (word.split("").map((char, charIndex) => {
                        const currentIndex = letterIndex

                        const isCorrect = written[currentIndex] === char
                        const style = {
                            color : isCorrect
                            ? "green" : written[currentIndex]
                            ? "red"
                            : "gray",
                        }

                        letterIndex++

                        return (
                            <span key={charIndex} style={style}>
                                {char}
                            </span>
                        )
                    }))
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

export default OneWord