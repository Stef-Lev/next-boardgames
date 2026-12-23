"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import type { IncomingChallenge, LobbyClientEvents, LobbyPlayer, LobbyServerEvents } from "./player-lobby";

export type LobbySocket = Socket<LobbyServerEvents, LobbyClientEvents>;

export function usePlayerLobby(socket: LobbySocket | null) {
  const [players, setPlayers] = useState<LobbyPlayer[]>([]);
  const [incomingChallenge, setIncomingChallenge] = useState<IncomingChallenge | null>(null);
  const [outgoingChallengeId, setOutgoingChallengeId] = useState<string | null>(null);
  const [busyPlayerId, setBusyPlayerId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const registeredProfile = useRef<{ name: string; color?: 1 | 2 } | null>(null);
  const registered = useRef(false);
  const outgoingRef = useRef<string | null>(null);
  const incomingRef = useRef<IncomingChallenge | null>(null);

  const disable = useCallback(() => {
    registered.current = false;
    registeredProfile.current = null;
    outgoingRef.current = null;
    incomingRef.current = null;
    setPlayers([]);
    setIncomingChallenge(null);
    setOutgoingChallengeId(null);
    setBusyPlayerId(null);
    setError("");
  }, []);

  const register = useCallback(async (name: string, color?: 1 | 2) => {
    if (!socket?.connected) {
      setError("Connect to the game server before joining the online lobby.");
      return false;
    }
    setBusy(true);
    setError("");
    try {
      const result = await socket.timeout(10000).emitWithAck("lobby:register", { name, color });
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      registeredProfile.current = { name, color };
      registered.current = true;
      return true;
    } catch {
      setError("Could not join the online lobby. Check your connection and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [socket]);

  const leave = useCallback(async () => {
    if (!socket?.connected) {
      setError("Reconnect before leaving the online lobby.");
      return false;
    }
    setBusy(true);
    setError("");
    try {
      const result = await socket.timeout(10000).emitWithAck("lobby:leave");
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      registered.current = false;
      registeredProfile.current = null;
      return true;
    } catch {
      setError("Could not leave the online lobby. Check your connection and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [socket]);

  const challenge = useCallback(async (targetId: string) => {
    if (!socket?.connected || busyPlayerId) return;
    setBusyPlayerId(targetId);
    setError("");
    try {
      const result = await socket.timeout(10000).emitWithAck("lobby:challenge", { targetId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      outgoingRef.current = result.value.challengeId;
      setOutgoingChallengeId(result.value.challengeId);
    } catch {
      setError("The player request timed out. Check your connection and try again.");
    } finally {
      setBusyPlayerId(null);
    }
  }, [busyPlayerId, socket]);

  const respond = useCallback(async (accept: boolean) => {
    const current = incomingChallenge;
    if (!socket?.connected || !current || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await socket.timeout(10000).emitWithAck("lobby:respond", {
        challengeId: current.challengeId,
        accept,
      });
      if (!result.ok) {
        setError(result.error);
        incomingRef.current = null;
        setIncomingChallenge(null);
        return;
      }
      incomingRef.current = null;
      setIncomingChallenge(null);
    } catch {
      setError("Could not respond to the player request. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }, [busy, incomingChallenge, socket]);

  const cancel = useCallback(async () => {
    const challengeId = outgoingChallengeId;
    if (!socket?.connected || !challengeId) return;
    try {
      const result = await socket.timeout(10000).emitWithAck("lobby:cancel-challenge", { challengeId });
      if (!result.ok) setError(result.error);
    } catch {
      setError("Could not cancel the player request. Check your connection and try again.");
    }
  }, [outgoingChallengeId, socket]);

  useEffect(() => {
    if (!socket) return;
    const onPlayers = (list: LobbyPlayer[]) => setPlayers(list.filter((player) => player.id !== socket.id));
    const onIncoming = (challengeInfo: IncomingChallenge) => {
      incomingRef.current = challengeInfo;
      setIncomingChallenge(challengeInfo);
    };
    const onResult = (result: { challengeId: string; status: "declined" | "unavailable" | "cancelled" }) => {
      if (result.challengeId === incomingRef.current?.challengeId) {
        incomingRef.current = null;
        setIncomingChallenge(null);
      }
      if (result.challengeId === outgoingRef.current) {
        outgoingRef.current = null;
        setOutgoingChallengeId(null);
        if (result.status !== "cancelled") {
          setError(result.status === "declined" ? "That player declined the request." : "That player is no longer available.");
        }
      }
    };
    const onConnect = () => {
      if (registered.current && registeredProfile.current) void register(registeredProfile.current.name, registeredProfile.current.color);
    };
    socket.on("lobby:players", onPlayers);
    socket.on("lobby:incoming-challenge", onIncoming);
    socket.on("lobby:challenge-result", onResult);
    socket.on("connect", onConnect);
    return () => {
      socket.off("lobby:players", onPlayers);
      socket.off("lobby:incoming-challenge", onIncoming);
      socket.off("lobby:challenge-result", onResult);
      socket.off("connect", onConnect);
    };
  }, [register, socket]);

  return { players, incomingChallenge, outgoingChallengeId, busyPlayerId, busy, error, register, leave, challenge, respond, cancel, disable };
}
