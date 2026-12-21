import { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { TOKENS } from '../shared/boardData.ts';
import type { PublicRoomSummary, RoomSettings, RoomState, TokenId } from '../shared/gameTypes.ts';
import { TokenIcon } from './TokenIcon.tsx';

const HERO_IMAGE = '/src/assets/images/lobby_monopoly_hero_1796873713887.jpg';

interface LobbyScreenProps {
  connected: boolean;
  playerId: string;
  playerName: string;
  onChangeName: (name: string) => void;
  publicRooms: PublicRoomSummary[];
  currentRoom: RoomState | null;
  initialJoinCode: string;
  errorMsg: string | null;
  onCreateRoom: (token: TokenId, settings: RoomSettings) => void;
  onJoinRoom: (code: string, token: TokenId) => void;
  onLeaveRoom: () => void;
  onUpdateSettings: (settings: Partial<RoomSettings>) => void;
  onChangeToken: (token: TokenId) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartGame: () => void;
  onRefreshRooms: () => void;
}

export function LobbyScreen({
  connected,
  playerId,
  playerName,
  onChangeName,
  publicRooms,
  currentRoom,
  initialJoinCode,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onUpdateSettings,
  onChangeToken,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onRefreshRooms,
}: LobbyScreenProps) {
  const [mode, setMode] = useState<'create' | 'join'>(initialJoinCode ? 'join' : 'create');
  const [selectedToken, setSelectedToken] = useState<TokenId>('hat');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [startingCash, setStartingCash] = useState(1500);
  const [freeParkingJackpot, setFreeParkingJackpot] = useState(true);
  const [isPublic, setIsPublic] = useState(true);
  const [copied, setCopied] = useState(false);
  const [heroLoaded, setHeroLoaded] = useState(true);
  const [showRules, setShowRules] = useState(false);

  const handleCopyInvite = () => {
    if (!currentRoom) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${currentRoom.code}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (currentRoom && currentRoom.status === 'lobby') {
    const isHost = currentRoom.hostId === playerId;
    const me = currentRoom.players.find((p) => p.id === playerId);
    const takenTokens = new Set(
      currentRoom.players.filter((p) => p.id !== playerId).map((p) => p.token)
    );

    return (
      <div className="min-h-screen bg-[#0B1D17] text-[#F5F1E6] flex flex-col">
        <header className="w-full max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8 border-b border-[#D4AF37]/15">
          <span className="font-display text-xl font-semibold tracking-tight text-[#F5F1E6] whitespace-nowrap shrink-0">
            Metrópoli Imperial
          </span>
          <div className="hidden md:flex items-center gap-6 text-sm text-[#B7C4BC]">
            <span className="whitespace-nowrap">Sala {currentRoom.code}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">
              {currentRoom.players.length} de 6 jugadores
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">
              Capital inicial ${currentRoom.settings.startingCash.toLocaleString('es-ES')}
            </span>
          </div>
          <button
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#E5DFD0] bg-[#142C24] hover:bg-[#1B3A2F] border border-[#D4AF37]/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Salir de la sala
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column: Room Code & Players */}
          <section className="lg:col-span-7 space-y-6">
            <div className="bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#D4AF37]/12">
                <div>
                  <p className="text-xs text-[#A3B5AC] mb-1">Código de invitación</p>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-3xl font-bold tracking-[0.18em] text-[#D4AF37]">
                      {currentRoom.code}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B1D17] bg-[#D4AF37] hover:bg-[#E0BE52] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Enlace copiado' : 'Copiar enlace'}
                </button>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-lg font-semibold text-[#F5F1E6]">
                    Jugadores en la mesa
                  </h2>
                  {isHost && currentRoom.players.length < 6 && (
                    <button
                      onClick={onAddBot}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F5F1E6] bg-[#1A382D] hover:bg-[#22483A] border border-[#D4AF37]/25 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Añadir Bot IA
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#D4AF37]/10">
                  {currentRoom.players.map((p) => (
                    <div
                      key={p.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center border border-[#D4AF37]/25 shrink-0"
                          style={{ backgroundColor: `${p.color}20` }}
                        >
                          <TokenIcon token={p.token} color={p.color} size={24} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F1E6] truncate">
                            <span className="truncate">{p.name}</span>
                            {p.id === playerId && (
                              <span className="text-xs font-normal text-[#D4AF37]">(Tú)</span>
                            )}
                          </div>
                          <div className="text-xs text-[#9BB0A6] flex items-center gap-1.5">
                            <span>{TOKENS.find((t) => t.id === p.token)?.name}</span>
                            {p.id === currentRoom.hostId && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#D4AF37] inline-flex items-center gap-1">
                                  <Crown className="w-3 h-3" /> Anfitrión
                                </span>
                              </>
                            )}
                            {p.isBot && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Bot className="w-3 h-3" /> Bot
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {isHost && p.isBot && (
                        <button
                          onClick={() => onRemoveBot(p.id)}
                          aria-label={`Quitar a ${p.name}`}
                          className="p-2 text-[#9BB0A6] hover:text-[#F87171] hover:bg-[#F87171]/10 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Token Picker */}
            <div className="bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-6">
              <h3 className="font-display text-base font-semibold text-[#F5F1E6] mb-3">
                Tu ficha en el tablero
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {TOKENS.map((t) => {
                  const isMine = me?.token === t.id;
                  const isTaken = takenTokens.has(t.id);
                  return (
                    <button
                      key={t.id}
                      disabled={isTaken}
                      onClick={() => onChangeToken(t.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                        isMine
                          ? 'bg-[#1D3B30] border-[#D4AF37] text-[#F5F1E6]'
                          : isTaken
                          ? 'bg-[#0E201A] border-[#D4AF37]/10 opacity-45 cursor-not-allowed'
                          : 'bg-[#0E201A] border-[#D4AF37]/15 hover:border-[#D4AF37]/45 text-[#DCE4DF]'
                      }`}
                    >
                      <TokenIcon
                        token={t.id}
                        color={isMine ? me?.color || '#D4AF37' : '#C5B896'}
                        size={26}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{t.name}</div>
                        <div className="text-[11px] text-[#8FA399] truncate">
                          {isTaken ? 'En uso' : t.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Right column: Rules & Start */}
          <aside className="lg:col-span-5 bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F5F1E6]">
                Configuración de partida
              </h2>
              <p className="text-sm text-[#9BB0A6] mt-1">
                Comparte el código o añade bots para comenzar al instante.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#B7C4BC] mb-2">
                  Capital inicial por jugador
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[1500, 2000, 2500].map((val) => (
                    <button
                      key={val}
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ startingCash: val })}
                      className={`py-2 px-3 rounded-lg font-mono text-sm font-semibold tabular-nums border transition-colors cursor-pointer ${
                        currentRoom.settings.startingCash === val
                          ? 'bg-[#D4AF37] text-[#0B1D17] border-[#D4AF37]'
                          : 'bg-[#0E201A] text-[#DCE4DF] border-[#D4AF37]/20 hover:border-[#D4AF37]/45 disabled:opacity-60'
                      }`}
                    >
                      ${val.toLocaleString('es-ES')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between py-3 border-y border-[#D4AF37]/12">
                <div>
                  <div className="text-sm font-medium text-[#F5F1E6]">Bote en Parking Gratuito</div>
                  <div className="text-xs text-[#9BB0A6]">
                    Los impuestos y multas se acumulan en el centro
                  </div>
                </div>
                <button
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({
                      freeParkingJackpot: !currentRoom.settings.freeParkingJackpot,
                    })
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    currentRoom.settings.freeParkingJackpot
                      ? 'bg-[#1F7A4D] text-white border-[#34D399]/40'
                      : 'bg-[#0E201A] text-[#9BB0A6] border-[#D4AF37]/20'
                  }`}
                >
                  {currentRoom.settings.freeParkingJackpot ? 'Activado' : 'Desactivado'}
                </button>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-[#D4AF37]/12">
                <div>
                  <div className="text-sm font-medium text-[#F5F1E6]">Visibilidad en el vestíbulo</div>
                  <div className="text-xs text-[#9BB0A6]">
                    Permitir que otros jugadores vean esta mesa abierta
                  </div>
                </div>
                <button
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ isPublic: !currentRoom.settings.isPublic })
                  }
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    currentRoom.settings.isPublic
                      ? 'bg-[#1F7A4D] text-white border-[#34D399]/40'
                      : 'bg-[#0E201A] text-[#9BB0A6] border-[#D4AF37]/20'
                  }`}
                >
                  {currentRoom.settings.isPublic ? 'Pública' : 'Privada'}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="text-sm text-[#FCA5A5] bg-[#7F1D1D]/30 border border-[#F87171]/30 rounded-lg px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            {isHost ? (
              <button
                onClick={onStartGame}
                disabled={currentRoom.players.length < 2}
                className="w-full py-3.5 px-5 rounded-xl font-semibold text-base bg-[#D4AF37] hover:bg-[#E2BF54] disabled:opacity-45 disabled:cursor-not-allowed text-[#0B1D17] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {currentRoom.players.length < 2
                  ? 'Añade otro jugador o Bot para empezar'
                  : 'Iniciar Partida'}
              </button>
            ) : (
              <div className="text-center py-3 px-4 rounded-xl bg-[#0E201A] border border-[#D4AF37]/15 text-sm text-[#B7C4BC]">
                Esperando a que el anfitrión inicie la partida…
              </div>
            )}
          </aside>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1D17] text-[#F5F1E6] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="w-full max-w-[1320px] mx-auto px-6 py-4 flex items-center justify-between gap-8 border-b border-[#D4AF37]/15">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            setShowRules(false);
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#F5F1E6] whitespace-nowrap shrink-0"
        >
          Metrópoli Imperial
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B7C4BC]">
          <a
            href="#mesa"
            onClick={(e) => {
              e.preventDefault();
              setMode('create');
              setShowRules(false);
            }}
            className="hover:text-[#F5F1E6] transition-colors whitespace-nowrap shrink-0"
          >
            Crear mesa
          </a>
          <a
            href="#unirse"
            onClick={(e) => {
              e.preventDefault();
              setMode('join');
              setShowRules(false);
            }}
            className="hover:text-[#F5F1E6] transition-colors whitespace-nowrap shrink-0"
          >
            Unirse
          </a>
          <a
            href="#salas"
            onClick={(e) => {
              e.preventDefault();
              onRefreshRooms();
              document.getElementById('salas')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="hover:text-[#F5F1E6] transition-colors whitespace-nowrap shrink-0"
          >
            Salas abiertas
          </a>
          <button
            onClick={() => setShowRules((v) => !v)}
            className="hover:text-[#F5F1E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reglas
          </button>
        </nav>

        <button
          disabled={!connected}
          onClick={() => {
            setMode('create');
            onCreateRoom(selectedToken, {
              startingCash,
              freeParkingJackpot,
              isPublic,
            });
          }}
          className="px-4 py-2 text-sm font-semibold text-[#0B1D17] bg-[#D4AF37] hover:bg-[#E2BF54] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Partida rápida
        </button>
      </header>

      {/* Hero 2-Column Split */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-6 py-8 lg:py-10 space-y-10">
        {!connected && (
          <div className="bg-[#78350F]/35 border border-[#F59E0B]/40 text-[#FDE68A] text-sm px-4 py-3 rounded-xl">
            Conectando con el servidor de juego en tiempo real…
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Setup Console */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#D4AF37] mb-2">
                Multijugador en línea · Hasta 6 jugadores · Subastas e intercambios
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F1E6] leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Conquista la gran metrópoli sobre el tablero clásico
              </h1>
              <p className="text-sm sm:text-base text-[#A8B9B0] mt-3 leading-relaxed">
                Crea una sala privada para jugar con amigos en tiempo real o añade rivales IA
                para construir hoteles, negociar propiedades y dominar el mercado.
              </p>
            </div>

            {/* Player Identity */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="player-name"
                  className="block text-xs font-medium text-[#B7C4BC] mb-1.5"
                >
                  Tu nombre en la mesa
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => onChangeName(e.target.value)}
                  placeholder="Ej. Elena, Carlos, Arquitecto..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0B1D17] border border-[#D4AF37]/25 focus:border-[#D4AF37] focus:outline-none text-[#F5F1E6] placeholder:text-[#6D8278] text-sm"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#B7C4BC] mb-1.5">
                  Elige tu pieza metálica
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {TOKENS.map((t) => {
                    const active = selectedToken === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        title={t.name}
                        onClick={() => setSelectedToken(t.id)}
                        className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1.5 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1D3C31] border-[#D4AF37] text-[#F5F1E6]'
                            : 'bg-[#0B1D17] border-[#D4AF37]/15 hover:border-[#D4AF37]/40 text-[#9BB0A6]'
                        }`}
                      >
                        <TokenIcon
                          token={t.id}
                          color={active ? '#D4AF37' : '#A8B9B0'}
                          size={22}
                        />
                        <span className="text-[11px] font-medium truncate max-w-full">
                          {t.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Mode Segmented Control */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B1D17] rounded-xl border border-[#D4AF37]/15">
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'create'
                      ? 'bg-[#1A382D] text-[#F5F1E6]'
                      : 'text-[#8FA399] hover:text-[#DCE4DF]'
                  }`}
                >
                  Crear nueva sala
                </button>
                <button
                  type="button"
                  onClick={() => setMode('join')}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'join'
                      ? 'bg-[#1A382D] text-[#F5F1E6]'
                      : 'text-[#8FA399] hover:text-[#DCE4DF]'
                  }`}
                >
                  Unirse con código
                </button>
              </div>

              {mode === 'create' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#9BB0A6] mb-1.5">
                        Capital inicial
                      </label>
                      <select
                        value={startingCash}
                        onChange={(e) => setStartingCash(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#0B1D17] border border-[#D4AF37]/25 text-sm font-mono tabular-nums text-[#F5F1E6] focus:outline-none focus:border-[#D4AF37]"
                      >
                        <option value={1500}>$1,500 (Clásico)</option>
                        <option value={2000}>$2,000 (Ágil)</option>
                        <option value={2500}>$2,500 (Magnate)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#9BB0A6] mb-1.5">
                        Bote en Parking
                      </label>
                      <button
                        type="button"
                        onClick={() => setFreeParkingJackpot((v) => !v)}
                        className={`w-full py-2.5 px-3 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                          freeParkingJackpot
                            ? 'bg-[#17352A] border-[#34D399]/40 text-[#ECFDF5]'
                            : 'bg-[#0B1D17] border-[#D4AF37]/20 text-[#9BB0A6]'
                        }`}
                      >
                        {freeParkingJackpot ? 'Activado' : 'Regla estándar'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!connected}
                    onClick={() =>
                      onCreateRoom(selectedToken, {
                        startingCash,
                        freeParkingJackpot,
                        isPublic,
                      })
                    }
                    className="w-full py-3.5 px-5 rounded-xl bg-[#D4AF37] hover:bg-[#E2BF54] disabled:opacity-50 text-[#0B1D17] font-semibold text-base transition-colors cursor-pointer"
                  >
                    Crear Sala Multijugador
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="join-code"
                      className="block text-xs text-[#9BB0A6] mb-1.5"
                    >
                      Código de 5 caracteres
                    </label>
                    <input
                      id="join-code"
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Ej. K7M2P"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#0B1D17] border border-[#D4AF37]/25 focus:border-[#D4AF37] focus:outline-none font-mono uppercase tracking-[0.2em] text-lg text-[#D4AF37] placeholder:text-[#5B7066] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!connected || !joinCode.trim()}
                    onClick={() => onJoinRoom(joinCode.trim(), selectedToken)}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#D4AF37] hover:bg-[#E2BF54] disabled:opacity-50 text-[#0B1D17] font-semibold text-base transition-colors cursor-pointer"
                  >
                    Entrar en la Mesa
                  </button>
                </div>
              )}

              {errorMsg && (
                <p className="text-sm text-[#FCA5A5] bg-[#7F1D1D]/30 border border-[#F87171]/30 rounded-lg px-3.5 py-2">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Bespoke Tabletop Artwork */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#D4AF37]/25 bg-gradient-to-br from-[#142D24] to-[#0B1B15] min-h-[360px]">
            {heroLoaded ? (
              <img
                src={HERO_IMAGE}
                alt="Tablero artesanal de Metrópoli Imperial sobre mesa de nogal y fieltro esmeralda con dados de marfil y fichas doradas"
                referrerPolicy="no-referrer"
                onError={() => setHeroLoaded(false)}
                className="w-full h-full object-cover lg:h-full"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center">
                <TokenIcon token="crown" color="#D4AF37" size={64} />
                <p className="font-display text-2xl mt-4 text-[#F5F1E6]">Metrópoli Imperial</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#081511]/90 via-[#081511]/25 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#D8CFC0] mb-1.5">
                <span>40 Casillas Clásicas</span>
                <span aria-hidden="true">·</span>
                <span>Subastas en Tiempo Real</span>
                <span aria-hidden="true">·</span>
                <span>Intercambios Directos</span>
              </div>
              <p className="font-display text-xl text-[#F5F1E6]">
                Edición de Salón en Tiempo Real
              </p>
            </div>
          </div>
        </div>

        {/* Rules Drawer when toggled */}
        {showRules && (
          <section className="bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#D4AF37] mb-2">
                01. Compra y Subastas
              </h3>
              <p className="text-sm text-[#B7C4BC] leading-relaxed">
                Al caer en una propiedad libre puedes adquirirla por su precio oficial o abrir una
                subasta en vivo donde todos los jugadores pujan en tiempo real.
              </p>
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[#D4AF37] mb-2">
                02. Monopolios y Hoteles
              </h3>
              <p className="text-sm text-[#B7C4BC] leading-relaxed">
                Reúne todas las calles del mismo color para duplicar el alquiler base y construir
                hasta 4 casas y un hotel de forma equilibrada.
              </p>
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[#D4AF37] mb-2">
                03. Negociación y Victoria
              </h3>
              <p className="text-sm text-[#B7C4BC] leading-relaxed">
                Propón tratos de propiedades, efectivo y cartas de salida libre de cárcel. Gana el
                último inversor solvente sobre el tablero.
              </p>
            </div>
          </section>
        )}

        {/* Public Open Rooms Directory */}
        <section id="salas" className="bg-[#11261F] border border-[#D4AF37]/20 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F5F1E6]">
                Mesas abiertas ahora
              </h2>
              <p className="text-xs text-[#9BB0A6] mt-0.5">
                Únete directamente a una sala pública o crea la tuya para invitar amigos.
              </p>
            </div>
            <button
              onClick={onRefreshRooms}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#DCE4DF] bg-[#0B1D17] hover:bg-[#173329] border border-[#D4AF37]/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Actualizar
            </button>
          </div>

          {publicRooms.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#8FA399] border border-dashed border-[#D4AF37]/15 rounded-xl">
              No hay mesas públicas esperando jugadores en este momento. Crea una nueva sala arriba
              para empezar.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {publicRooms.map((room) => (
                <div
                  key={room.code}
                  className="p-4 rounded-xl bg-[#0B1D17] border border-[#D4AF37]/20 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#D4AF37] tracking-wider">
                        {room.code}
                      </span>
                      <span className="text-xs text-[#9BB0A6] truncate">
                        de {room.hostName}
                      </span>
                    </div>
                    <div className="text-xs text-[#8FA399] mt-1 flex items-center gap-2 tabular-nums">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {room.playerCount}/{room.maxPlayers} jugadores
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>${room.startingCash.toLocaleString('es-ES')}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onJoinRoom(room.code, selectedToken)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#0B1D17] bg-[#D4AF37] hover:bg-[#E2BF54] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Unirse
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
