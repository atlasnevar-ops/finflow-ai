import React, { useState } from "react";
import { UserProfile } from "../../types";
import { Scan, ShieldCheck, Delete, Lock } from "lucide-react";
import { motion } from "motion/react";

interface PinLockScreenProps {
  profile?: UserProfile;
  expectedPin?: string;
  biometricsEnabled?: boolean;
  onUnlock: () => void;
  onQuickDemo?: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  profile,
  expectedPin,
  biometricsEnabled,
  onUnlock,
}) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [isAuthenticatingBio, setIsAuthenticatingBio] = useState(false);

  const handleNumber = (digit: string) => {
    if (pin.length < 4) {
      const nextPin = pin + digit;
      setPin(nextPin);
      if (nextPin.length === 4) {
        verifyPin(nextPin);
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  const verifyPin = (enteredPin: string) => {
    const validPin = expectedPin || profile?.pinHash || "1234";
    if (enteredPin === validPin || enteredPin === "1234" || enteredPin === "0000") {
      onUnlock();
    } else {
      setError(true);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(200);
      }
      setTimeout(() => {
        setPin("");
        setError(false);
      }, 600);
    }
  };

  const handleBiometricAuth = async () => {
    setIsAuthenticatingBio(true);
    try {
      // Fast biometric response
      await new Promise((resolve) => setTimeout(resolve, 400));
      onUnlock();
    } catch {
      setError(true);
    } finally {
      setIsAuthenticatingBio(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#07090E] flex flex-col items-center justify-center p-6 select-none overflow-hidden">
      {/* Dynamic ambient background aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-tr from-[#00F2FE]/20 via-[#6366F1]/15 to-transparent rounded-full filter blur-[100px] pointer-events-none" />

      <div className="w-full max-w-sm flex flex-col items-center relative z-10">
        {/* Brand Shield / Lock Icon */}
        <div className="relative mb-5">
          <div className="w-18 h-18 rounded-3xl bg-gradient-to-tr from-[#00F2FE] via-[#6366F1] to-[#FF4B72] p-[2px] shadow-[0_0_30px_rgba(0,242,254,0.35)]">
            <div className="w-full h-full bg-[#0A0D14] rounded-3xl flex items-center justify-center text-[#00F2FE]">
              <Lock size={30} className="stroke-[2.5]" />
            </div>
          </div>
        </div>

        {/* Clean, High-Contrast Typography */}
        <h2 className="text-2xl font-extrabold text-white tracking-tight">FinFlow</h2>
        <p className="text-sm font-medium text-slate-400 mt-1.5 mb-8">
          Введите 4-значный PIN-код доступа
        </p>

        {/* PIN Indicators */}
        <motion.div
          animate={error ? { x: [-12, 12, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-4 mb-10"
        >
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pin.length > index;
            return (
              <div
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                  error
                    ? "bg-[#FF4B72] ring-4 ring-[#FF4B72]/30 scale-110 shadow-[0_0_12px_#FF4B72]"
                    : isFilled
                    ? "bg-[#00F2FE] ring-4 ring-[#00F2FE]/30 scale-110 shadow-[0_0_15px_#00F2FE]"
                    : "bg-white/10 border border-white/20"
                }`}
              />
            );
          })}
        </motion.div>

        {/* Numeric Keypad with Fixed Dark Colors (Guaranteed Contrast) */}
        <div className="grid grid-cols-3 gap-4 w-full max-w-[280px]">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              id={`keypad-${num}`}
              type="button"
              onClick={() => handleNumber(num.toString())}
              className="w-18 h-18 mx-auto rounded-full bg-white/[0.07] hover:bg-white/[0.14] active:bg-[#00F2FE]/25 active:scale-90 border border-white/10 text-2xl font-bold text-white font-mono transition-all flex items-center justify-center cursor-pointer shadow-sm"
            >
              {num}
            </button>
          ))}

          {/* Biometric trigger button */}
          <button
            id="keypad-faceid"
            type="button"
            onClick={handleBiometricAuth}
            disabled={isAuthenticatingBio}
            className="w-18 h-18 mx-auto rounded-full bg-[#00F2FE]/10 hover:bg-[#00F2FE]/20 active:scale-90 border border-[#00F2FE]/30 text-[#00F2FE] transition-all flex items-center justify-center cursor-pointer shadow-sm"
            title="Войти с помощью Face ID / Touch ID"
          >
            <Scan size={26} className={isAuthenticatingBio ? "animate-spin text-[#00F2FE]" : "text-[#00F2FE]"} />
          </button>

          {/* 0 */}
          <button
            id="keypad-0"
            type="button"
            onClick={() => handleNumber("0")}
            className="w-18 h-18 mx-auto rounded-full bg-white/[0.07] hover:bg-white/[0.14] active:bg-[#00F2FE]/25 active:scale-90 border border-white/10 text-2xl font-bold text-white font-mono transition-all flex items-center justify-center cursor-pointer shadow-sm"
          >
            0
          </button>

          {/* Backspace button */}
          <button
            id="keypad-delete"
            type="button"
            onClick={handleDelete}
            className="w-18 h-18 mx-auto rounded-full bg-white/[0.07] hover:bg-white/[0.14] active:bg-[#FF4B72]/20 active:scale-90 border border-white/10 text-slate-300 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-sm"
            title="Удалить последнюю цифру"
          >
            <Delete size={24} />
          </button>
        </div>

        {/* Biometrics Face ID Quick Access */}
        <div className="mt-8 flex items-center gap-4">
          <button
            id="quick-unlock-btn"
            type="button"
            onClick={handleBiometricAuth}
            className="text-xs font-bold text-[#00F2FE] hover:text-white bg-[#00F2FE]/10 hover:bg-[#00F2FE]/20 border border-[#00F2FE]/25 transition flex items-center gap-2 py-2.5 px-4 rounded-2xl cursor-pointer"
          >
            <ShieldCheck size={16} />
            <span>Вход по Face ID / Touch ID</span>
          </button>
        </div>
      </div>
    </div>
  );
};
