import Head from "next/head";
import { useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GameContext } from "./index"; // ✅ reuse context from index.tsx

import "@/i18n/i18n";
import AdminPage from "@/components/AdminPage";
import { Game } from "@/types/game";
import { toast } from "sonner";

export default function HostPage() {
  const { t } = useTranslation();
  const { setHostPassword } = useContext(GameContext);

  const ws = useRef<WebSocket | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [registeredRoomCode, setRegisteredRoomCode] = useState<string | null>(null);
  const [hostPassword, setLocalHostPassword] = useState<string>("");

  useEffect(() => {
    // When the host page mounts, connect via WebSocket and request to host a room
    ws.current = new WebSocket(`ws://localhost:8080/api/ws`);
    ws.current.onopen = () => {
      ws.current?.send(JSON.stringify({ action: "host_room" }));
    };

    ws.current.onmessage = (evt: MessageEvent) => {
      const json = JSON.parse(evt.data);
      if (json.action === "host_room") {
        console.debug("Received host_room response:", json);
        console.debug("Setting hostPassword to:", json.hostPassword);
        setPlayerId(json.id);
        setRegisteredRoomCode(json.room);
        setGame(json.game);
        setLocalHostPassword(json.hostPassword);
        setHostPassword(json.hostPassword);
      } else if (json.action === "error") {
        toast.error(json.message || t("error"));
      }
    };

    ws.current.onerror = (e) => {
      console.error("WebSocket error", e);
      toast.error(t("WebSocket connection failed"));
    };

    return () => {
      ws.current?.close();
    };
  }, [t, setHostPassword, setLocalHostPassword]);

  if (!registeredRoomCode) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center">
        <Head>
          <title>{t("Host Game")} - Friendly Feud</title>
        </Head>
        <p className="text-2xl font-semibold text-foreground">{t("Creating your room...")}</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{t("Host Game")} - Friendly Feud</title>
      </Head>
      <div className="flex w-full flex-col items-center py-10">
        <h1 className="mb-5 text-3xl font-bold text-foreground">{t("Host Dashboard")}</h1>
        <p className="mb-3 text-xl">
          {t("Room Code")}: <span className="font-mono text-primary-500">{registeredRoomCode}</span>
        </p>

        {game && ws.current ? (
          <div className="w-full lg:w-3/4">
            {console.debug("Rendering AdminPage with hostPassword:", hostPassword)}
            <AdminPage
              // @ts-expect-error: AdminPage expects ws ref
              ws={ws}
              game={game}
              playerId={playerId}
              setGame={setGame}
              room={registeredRoomCode}
              hostPassword={hostPassword}
              quitGame={() => {
                ws.current?.send(
                  JSON.stringify({
                    action: "quit",
                    host: true,
                    id: playerId,
                    room: registeredRoomCode,
                  })
                );
              }}
            />
          </div>
        ) : (
          <p className="text-foreground">{t("Loading game controls...")}</p>
        )}
      </div>
    </>
  );
}
