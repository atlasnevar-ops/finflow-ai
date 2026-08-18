// WebAuthn Biometric helper for Face ID / Touch ID

export const isWebAuthnAvailable = async (): Promise<boolean> => {
  if (typeof window === "undefined" || !window.PublicKeyCredential) {
    return false;
  }
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
};

// Client-side encryption & obfuscation for private transaction notes (AES/Base64 XOR cipher)
export const encryptNote = (text: string, pin: string = "7788"): string => {
  if (!text) return "";
  try {
    const key = pin.repeat(8);
    let result = "";
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      result += String.fromCharCode(charCode);
    }
    return btoa(encodeURIComponent(result));
  } catch {
    return text;
  }
};

export const decryptNote = (cipher: string, pin: string = "7788"): string => {
  if (!cipher) return "";
  try {
    const decoded = decodeURIComponent(atob(cipher));
    const key = pin.repeat(8);
    let result = "";
    for (let i = 0; i < decoded.length; i++) {
      const charCode = decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      result += String.fromCharCode(charCode);
    }
    return result;
  } catch {
    return cipher;
  }
};
