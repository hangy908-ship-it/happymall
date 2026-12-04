import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, Mail } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GateSkeleton, Screen } from "@/components/chrome";
import { Button, Field, StatusBlock } from "@/components/ui";
import { cn } from "@/lib/cn";
import { countryName, countries, countryFromLanguage, detectCountryIso, findCountry, type Country } from "@/lib/countries";
import { useCopy } from "@/lib/copy";
import { isEmail, isPhone } from "@/lib/format";
import { runSubmit } from "@/lib/submit";
import { useSession, useStore } from "@/lib/store";
import { authClient } from "@/lib/auth/client";
import { getMyAccountState } from "@/lib/account";

export const Route = createFileRoute("/auth")({ component: AuthPage });

function Flag({ iso }: { iso: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="text-[10px] font-semibold uppercase">{iso}</span>;
  return (
    <img
      src={`https://flagcdn.com/24x18/${iso.toLowerCase()}.png`}
      alt=""
      width={20}
      height={15}
      className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover"
      onError={() => setFailed(true)}
    />
  );
}

const captchaAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function nextCaptcha() {
  let code = "";
  for (let i = 0; i < 4; i += 1) code += captchaAlphabet[Math.floor(Math.random() * captchaAlphabet.length)];
  return code;
}

function paintCaptcha(canvas: HTMLCanvasElement, code: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#f4f6f8";
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 36; i += 1) {
    ctx.fillStyle = `rgba(90, 96, 120, ${0.15 + Math.random() * 0.45})`;
    ctx.beginPath();
    ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.3 + 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  code.split("").forEach((char, index) => {
    const slot = width / code.length;
    ctx.save();
    ctx.translate(slot * index + slot / 2, height / 2 + 8);
    ctx.rotate((Math.random() - 0.5) * 0.45);
    ctx.font = "600 22px Georgia, serif";
    ctx.fillStyle = `hsl(${250 + Math.random() * 40} 18% ${32 + Math.random() * 18}%)`;
    ctx.textAlign = "center";
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });
}

function AuthPage() {
  const ready = useStore((state) => state.ready);
  const user = useSession();
  const issued = useStore((state) => state.issued);
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const syncAuthenticatedUser = useStore((state) => state.syncAuthenticatedUser);
  const dismissIssued = useStore((state) => state.dismissIssued);
  const enterGuestMode = useStore((state) => state.enterGuestMode);
  const navigate = useNavigate();
  const nextPath = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("next") === "/admin" ? "/admin" : "/home";
  const [tab, setTab] = useState<"register" | "login">(() => {
    if (typeof window === "undefined") return "register";
    if (new URLSearchParams(window.location.search).get("next") === "/admin") return "login";
    if (sessionStorage.getItem("lanli-auth-tab") === "login") {
      sessionStorage.removeItem("lanli-auth-tab");
      return "login";
    }
    return "register";
  });
  const [phase, setPhase] = useState<"form" | "submitting" | "success" | "net">("form");
  const [hold, setHold] = useState(false);
  const [email, setEmail] = useState("");
  const [national, setNational] = useState("");
  const [country, setCountry] = useState<Country>(() => countryFromLanguage() ?? findCountry("US") ?? countries[0]!);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState("");
  const countryPicked = useRef(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPassTouched, setRegPassTouched] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [taken, setTaken] = useState<"email" | "phone" | null>(null);
  const [registerError, setRegisterError] = useState("");
  const [badCred, setBadCred] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const [captchaCode, setCaptchaCode] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaWrong, setCaptchaWrong] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const stay = hold || phase === "success";

  useEffect(() => {
    const local = countryFromLanguage();
    if (local && !countryPicked.current) setCountry(local);
    let stop = false;
    void detectCountryIso().then((iso) => {
      if (stop || countryPicked.current) return;
      const match = findCountry(iso);
      if (match) setCountry(match);
    });
    return () => {
      stop = true;
    };
  }, []);

  useEffect(() => {
    if (!ready || stay) return;
    if (user && nextPath !== "/admin") navigate({ to: nextPath, replace: true });
  }, [ready, stay, user, nextPath, navigate]);

  useEffect(() => {
    if (!captchaOpen || !captchaCode) return;
    const canvas = canvasRef.current;
    if (canvas) paintCaptcha(canvas, captchaCode);
  }, [captchaOpen, captchaCode]);

  if (!ready) return <GateSkeleton />;
  if (!stay && user && nextPath !== "/admin") return <GateSkeleton />;

  const fullPhone = `+${country.dial}${national.replace(/\D/g, "")}`;
  const emailOk = isEmail(email);
  const phoneOk = isPhone(fullPhone);
  const passOk = regPassword.length >= 6;
  const canRegister = emailOk && phoneOk && passOk;
  const canLogin = username.trim().length > 0 && password.length > 0;

  const filteredCountries = countries
    .filter((item) => {
      const query = countryQuery.trim().toLowerCase();
      if (!query) return true;
      const dial = query.replace(/^\+/, "");
      return (
        item.en.toLowerCase().includes(query) ||
        item.zh.includes(countryQuery.trim()) ||
        item.iso.toLowerCase().includes(query) ||
        item.dial.startsWith(dial)
      );
    })
    .sort((a, b) => countryName(a, lang).localeCompare(countryName(b, lang), lang === "zh" ? "zh" : "en"));
  const emailError =
    taken === "email" ? t.emailTaken : emailTouched && !email.trim() ? t.fieldRequired : emailTouched && !emailOk ? t.emailInvalid : undefined;
  const passError = regPassTouched && regPassword.length > 0 && !passOk ? t.passPh : undefined;
  const phoneError =
    taken === "phone" ? t.phoneTaken : phoneTouched && !national.trim() ? t.fieldRequired : phoneTouched && !phoneOk ? t.phoneInvalid : undefined;

  function openCaptcha() {
    if (!canRegister || phase === "submitting") return;
    setCaptchaInput("");
    setCaptchaWrong(false);
    setCaptchaCode(nextCaptcha());
    setCaptchaOpen(true);
  }

  function confirmCaptcha() {
    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setCaptchaWrong(true);
      setCaptchaInput("");
      setCaptchaCode(nextCaptcha());
      return;
    }
    setCaptchaOpen(false);
    void submitRegister();
  }

  async function submitRegister() {
    if (!canRegister) return;
    setHold(true);
    setPhase("submitting");
    setTaken(null);
    setRegisterError("");
    const online = await runSubmit();
    if (!online) {
      setHold(false);
      setPhase("net");
      return;
    }
    const signupPayload = {
      email: email.trim().toLowerCase(),
      password: regPassword,
      name: email.trim().split("@")[0] || "Member",
      phone: fullPhone,
    };
    const result = await authClient.signUp.email(
      signupPayload as Parameters<typeof authClient.signUp.email>[0],
    );
    if (result.error) {
      const message = String(result.error.message ?? "");
      const code = String((result.error as { code?: string }).code ?? "");
      const detail = `${code} ${message}`.toLowerCase();
      const phoneConflict = detail.includes("phone") && (detail.includes("exist") || detail.includes("taken") || detail.includes("unique") || detail.includes("already"));
      const emailConflict = (detail.includes("email") && (detail.includes("exist") || detail.includes("taken") || detail.includes("unique") || detail.includes("already"))) || detail.includes("user_already_exists") || detail.includes("user already exists");
      setHold(false);
      setTaken(phoneConflict ? "phone" : emailConflict ? "email" : null);
      setRegisterError(phoneConflict || emailConflict ? "" : message || "注册暂时未能完成，请稍后重试。");
      setPhase("form");
      return;
    }
    try {
      const profile = await getMyAccountState();
      syncAuthenticatedUser({
        id: profile.id,
        username: profile.username,
        email: profile.email,
        phone: profile.phone ?? fullPhone,
        bound: profile.bound,
      });
      dismissIssued();
      setHold(false);
      navigate({ to: "/home" });
    } catch {
      await authClient.signOut();
      setHold(false);
      setPhase("net");
    }
  }

  async function submitLogin() {
    if (!canLogin) return;
    setHold(true);
    setPhase("submitting");
    setBadCred(false);
    const online = await runSubmit();
    if (!online) {
      setHold(false);
      setPhase("net");
      return;
    }
    const result = await authClient.signIn.email({
      email: username.trim().toLowerCase(),
      password,
    });
    if (result.error) {
      setHold(false);
      setBadCred(true);
      setPhase("form");
      return;
    }
    try {
      const profile = await getMyAccountState();
      syncAuthenticatedUser({
        id: profile.id,
        username: profile.username,
        email: profile.email,
        phone: profile.phone ?? "",
        bound: profile.bound,
      });
      setPhase("success");
    } catch {
      await authClient.signOut();
      setHold(false);
      setPhase("net");
    }
  }

  const showLoginSuccess = phase === "success" && tab === "login";

  return (
    <Screen testId="auth" title={tab === "register" ? t.register : t.login} onBack={() => navigate({ to: "/" })}>
      <div className="space-y-4">
        {phase === "net" ? (
          <StatusBlock tone="danger" title={t.netFail} body={t.netFailBody}>
            <Button
              variant="secondary"
              onClick={() => {
                setPhase("form");
              }}
            >
              {t.retry}
            </Button>
          </StatusBlock>
        ) : null}

        {showLoginSuccess ? (
          <StatusBlock tone="ok" title={t.loginSuccess}>
            <Button
              block
              onClick={() => {
                setHold(false);
                navigate({ to: nextPath });
              }}
            >
              {nextPath === "/admin" ? (lang === "zh" ? "进入后台管理" : "Enter admin") : t.enterMall}
            </Button>
          </StatusBlock>
        ) : null}

        {phase !== "success" ? (
          <>
            <div role="tablist" aria-label={t.login} className="grid grid-cols-2 gap-2">
              {(["register", "login"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={tab === item}
                  disabled={phase === "submitting"}
                  className={cn(
                    "h-11 rounded-full text-sm font-medium",
                    tab === item ? "bg-accent text-accent-fg" : "bg-sheet text-muted",
                  )}
                  onClick={() => {
                    setTab(item);
                    setPhase("form");
                    setTaken(null);
                    setBadCred(false);
                  }}
                >
                  {item === "register" ? t.register : t.login}
                </button>
              ))}
            </div>

            {tab === "register" ? (
              <div className="space-y-3 rounded-3xl bg-sheet p-4">
                <p className="text-sm font-semibold">{t.register}</p>
                <div>
                  <div className={cn("flex items-center gap-1 rounded-xl bg-paper px-2", phoneError && "ring-1 ring-danger")}>
                    <button
                      type="button"
                      className="press flex h-11 shrink-0 items-center gap-1 rounded-lg px-1 text-sm"
                      aria-expanded={countryOpen}
                      aria-haspopup="listbox"
                      disabled={phase === "submitting"}
                      onClick={() => setCountryOpen((open) => !open)}
                    >
                      <Flag iso={country.iso} />
                      <span className="tabular-nums">+{country.dial}</span>
                    </button>
                    <input
                      className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={national}
                      data-invalid={phoneError ? "true" : "false"}
                      disabled={phase === "submitting"}
                      placeholder={t.phonePh}
                      onBlur={() => setPhoneTouched(true)}
                      onChange={(event) => {
                        setNational(event.target.value.replace(/[^\d\s-]/g, ""));
                        setTaken(null);
                        setRegisterError("");
                      }}
                    />
                  </div>
                  {countryOpen ? (
                    <div className="mt-2 overflow-hidden rounded-xl border border-line bg-sheet">
                      <input
                        className="h-11 w-full border-b border-line px-3 text-sm outline-none"
                        value={countryQuery}
                        placeholder={t.countrySearch}
                        onChange={(event) => setCountryQuery(event.target.value)}
                      />
                      <ul className="max-h-56 overflow-y-auto" role="listbox" aria-label={t.phone}>
                        {filteredCountries.length === 0 ? <li className="px-3 py-3 text-sm text-muted">{t.countryNone}</li> : null}
                        {filteredCountries.map((item) => (
                          <li key={item.iso}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={item.iso === country.iso}
                              className={cn(
                                "press flex h-11 w-full items-center gap-2 px-3 text-left text-sm",
                                item.iso === country.iso && "bg-accent/10",
                              )}
                              onClick={() => {
                                countryPicked.current = true;
                                setCountry(item);
                                setCountryOpen(false);
                                setCountryQuery("");
                                setTaken(null);
                              }}
                            >
                              <Flag iso={item.iso} />
                              <span className="min-w-0 flex-1 truncate">{countryName(item, lang)}</span>
                              <span className="tabular-nums text-muted">+{item.dial}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {phoneError ? (
                    <p role="alert" className="mt-1 text-xs text-danger">
                      {phoneError}
                    </p>
                  ) : null}
                </div>
                <IconField icon={<Mail className="size-4" />} tone="danger" error={emailError}>
                  <input
                    className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    data-invalid={emailError ? "true" : "false"}
                    disabled={phase === "submitting"}
                    placeholder={t.emailPh}
                    onBlur={() => setEmailTouched(true)}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setTaken(null);
                      setRegisterError("");
                    }}
                  />
                </IconField>
                <IconField icon={<Lock className="size-4" />} tone="danger" error={passError}>
                  <input
                    className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
                    type="password"
                    autoComplete="new-password"
                    value={regPassword}
                    data-invalid={passError ? "true" : "false"}
                    disabled={phase === "submitting"}
                    placeholder={t.passPh}
                    onBlur={() => setRegPassTouched(true)}
                    onChange={(event) => setRegPassword(event.target.value)}
                  />
                </IconField>
                <p className="text-xs leading-5 text-danger">{t.contactNote}</p>
                {!emailOk || !phoneOk ? <p className="text-xs text-muted">{t.needBoth}</p> : null}
                {registerError ? <p role="alert" className="text-xs text-danger">{registerError}</p> : null}
                <Button block loading={phase === "submitting"} disabled={!canRegister} onClick={openCaptcha}>
                  {phase === "submitting" ? t.submitting : t.confirmRegister}
                </Button>
                <Button
                  block
                  variant="secondary"
                  onClick={() => {
                    enterGuestMode();
                    navigate({ to: "/home", replace: true });
                  }}
                >
                  {lang === "zh" ? "直接进入商城（开发测试）" : "Enter mall directly (test mode)"}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Field label={t.email}>
                  <input
                    className="field-input"
                    type="email"
                    autoComplete="email"
                    value={username}
                    placeholder={t.emailPh}
                    disabled={phase === "submitting"}
                    onChange={(event) => {
                      setUsername(event.target.value);
                      setBadCred(false);
                    }}
                  />
                </Field>
                <Field label={t.password} error={badCred ? t.credInvalid : undefined}>
                  <div className="flex gap-2">
                    <input
                      className="field-input"
                      type={showPass ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      data-invalid={badCred ? "true" : "false"}
                      disabled={phase === "submitting"}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setBadCred(false);
                      }}
                    />
                    <button type="button" className="press h-11 shrink-0 rounded-lg border border-line px-3 text-sm" onClick={() => setShowPass((value) => !value)}>
                      {showPass ? t.hide : t.reveal}
                    </button>
                  </div>
                </Field>
                <Button block loading={phase === "submitting"} disabled={!canLogin} onClick={() => void submitLogin()}>
                  {phase === "submitting" ? t.submitting : t.confirmLogin}
                </Button>
              </div>
            )}
          </>
        ) : null}
      </div>
      {captchaOpen
        ? createPortal(
            <div className="absolute inset-0 z-30 flex items-center px-4">
              <button type="button" className="absolute inset-0 bg-black/45" aria-label="close" onClick={() => setCaptchaOpen(false)} />
              <div className="relative w-full overflow-hidden rounded-md bg-white shadow-xl">
                <div className="bg-[#243044] px-4 py-3 text-center text-[15px] font-semibold text-white">{t.humanCheck}</div>
                <div className="space-y-3 px-3 py-3">
                  <div className="flex items-center gap-2">
                    <input
                      className="h-11 min-w-0 flex-1 rounded-md border border-[#e4b48a] px-3 text-sm outline-none"
                      value={captchaInput}
                      placeholder={t.captchaPh}
                      autoComplete="off"
                      autoCapitalize="characters"
                      onChange={(event) => {
                        setCaptchaInput(event.target.value);
                        setCaptchaWrong(false);
                      }}
                    />
                    <canvas
                      ref={canvasRef}
                      width={120}
                      height={44}
                      className="h-11 w-24 shrink-0 cursor-pointer bg-[#f4f6f8]"
                      onClick={() => {
                        setCaptchaInput("");
                        setCaptchaWrong(false);
                        setCaptchaCode(nextCaptcha());
                      }}
                    />
                  </div>
                  {captchaWrong ? <p className="text-xs text-danger">{t.captchaWrong}</p> : null}
                  <button type="button" className="press h-11 w-full rounded-md bg-[#1a73e8] text-sm font-semibold text-white" onClick={confirmCaptcha}>
                    {t.captchaConfirm}
                  </button>
                </div>
              </div>
            </div>,
            document.querySelector(".device") ?? document.body,
          )
        : null}
    </Screen>
  );
}

function IconField({
  icon,
  tone,
  error,
  children,
}: {
  icon: ReactNode;
  tone: "ok" | "danger";
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className={cn("flex items-center gap-2 rounded-xl bg-paper px-3", error && "ring-1 ring-danger")}>
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full text-white",
            tone === "ok" ? "bg-ok" : "bg-danger",
          )}
        >
          {icon}
        </span>
        {children}
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
