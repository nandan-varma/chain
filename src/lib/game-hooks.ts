import { useCallback, useEffect, useRef, useState } from "react"
import {
  get,
  onDisconnect,
  onValue,
  ref,
  runTransaction,
  set,
  update,
} from "firebase/database"

import { database, ensureSignedIn } from "./firebase"
import {
  applyMove,
  checkVictory,
  createInitialGameState,
  getNextPlayer,
} from "./game-logic"
import type { GameState, Player } from "./game-types"

const GAME_REF_PREFIX = "chain"

function generateSecureGameId(): string {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0"))
    .join("")
    .toUpperCase()
}

export async function createGame(): Promise<string> {
  const uid = await ensureSignedIn()
  const gameId = generateSecureGameId()
  const initialState = createInitialGameState()
  await set(ref(database, `${GAME_REF_PREFIX}/${gameId}`), {
    ...initialState,
    gameStatus: "waiting",
    hostConnected: true,
    joinerConnected: false,
    createdBy: "host",
    hostUid: uid,
    createdAt: Date.now(),
  })
  return gameId
}

export type JoinGameResult = "ok" | "full" | "missing"

export async function joinGame(gameId: string): Promise<JoinGameResult> {
  const uid = await ensureSignedIn()
  const gameRef = ref(database, `${GAME_REF_PREFIX}/${gameId}`)
  const snapshot = await get(gameRef)
  if (!snapshot.exists()) return "missing"
  const data = snapshot.val()
  if (data.hostUid === uid) return "full"
  if (data.joinerUid && data.joinerUid !== uid) return "full"
  try {
    await update(gameRef, {
      createdBy: "joiner",
      joinerUid: uid,
      joinerConnected: true,
      gameStatus: "playing",
    })
  } catch (err) {
    // A competing joiner can take the seat between our read and write; the rule denies the overwrite.
    if (err instanceof Error && /permission[_ ]denied/i.test(err.message)) {
      return "full"
    }
    throw err
  }
  return "ok"
}

export function useGameListener(gameId: string, playerType: "host" | "joiner") {
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!gameId) return
    const gameRef = ref(database, `${GAME_REF_PREFIX}/${gameId}`)
    const disconnect = onDisconnect(gameRef)
    const seatField = playerType === "host" ? "hostUid" : "joinerUid"
    let disconnectArmed = false
    let unsubscribe: (() => void) | null = null
    let cancelled = false

    ensureSignedIn()
      .then((uid) => {
        if (cancelled) return
        unsubscribe = onValue(gameRef, (snapshot) => {
          const data = snapshot.val()
          if (!data) {
            setError("Game not found")
            setLoading(false)
            return
          }
          // Rules only accept writes from seated players, so arm the presence hook once this uid holds the seat.
          if (!disconnectArmed && data[seatField] === uid) {
            disconnectArmed = true
            disconnect.update({
              [playerType === "host" ? "hostConnected" : "joinerConnected"]: false,
            })
          }
          applySnapshot(data)
        })
      })
      .catch((err: unknown) => {
        console.error("Sign-in failed:", err)
        setError("Could not connect to the game server")
        setLoading(false)
      })

    function applySnapshot(data: Record<string, unknown> & Partial<GameState>) {
      setGameState({
        board: data.board || [],
        currentPlayer: data.currentPlayer || 1,
        gameStatus: data.gameStatus || "waiting",
        winner: data.winner || null,
        moveCount: data.moveCount || 0,
        hostConnected: data.hostConnected ?? false,
        joinerConnected: data.joinerConnected ?? false,
        createdBy: data.createdBy || null,
      })
      setLoading(false)
    }

    return () => {
      cancelled = true
      unsubscribe?.()
      if (disconnectArmed) disconnect.cancel()
    }
  }, [gameId, playerType])

  return { gameState, loading, error }
}

export function useGameActions(
  gameId: string,
  playerType: "host" | "joiner",
  gameState: GameState | null
) {
  const pendingRef = useRef(false)
  const [error, setError] = useState<string | null>(null)

  const makeMove = useCallback(
    async (row: number, col: number) => {
      if (pendingRef.current || !gameState) return
      if (gameState.gameStatus !== "playing") return
      const myPlayer: Player = playerType === "host" ? 1 : 2
      if (gameState.currentPlayer !== myPlayer) return

      pendingRef.current = true
      setError(null)
      const gameRef = ref(database, `${GAME_REF_PREFIX}/${gameId}`)

      try {
        await runTransaction(gameRef, (current) => {
          if (!current) return
          if (current.gameStatus !== "playing") return current
          if (current.currentPlayer !== myPlayer) return current

          const { board: newBoard } = applyMove(
            current.board,
            row,
            col,
            myPlayer
          )
          const nextPlayer = getNextPlayer(myPlayer)
          const { winner, gameStatus } = checkVictory(
            newBoard,
            (current.moveCount || 0) + 1
          )

          return {
            ...current,
            board: newBoard,
            currentPlayer: nextPlayer,
            gameStatus,
            winner,
            moveCount: (current.moveCount || 0) + 1,
          }
        })
      } catch (err) {
        console.error("Move failed:", err)
        setError("Move failed. Please try again.")
      } finally {
        pendingRef.current = false
      }
    },
    [gameId, gameState, playerType]
  )

  const resetGame = useCallback(async () => {
    const gameRef = ref(database, `${GAME_REF_PREFIX}/${gameId}`)
    await update(gameRef, createInitialGameState())
  }, [gameId])

  const leaveGame = useCallback(async () => {
    const gameRef = ref(database, `${GAME_REF_PREFIX}/${gameId}`)
    await update(gameRef, {
      [playerType === "host" ? "hostConnected" : "joinerConnected"]: false,
    })
  }, [gameId, playerType])

  return { makeMove, resetGame, leaveGame, error }
}
