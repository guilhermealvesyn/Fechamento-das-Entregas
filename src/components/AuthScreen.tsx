import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { LogIn, MonitorCheck, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

export function AuthScreen() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleGoogleLogin() {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Não foi possível concluir o acesso com sua conta Google.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white border border-[#E1E5EA] rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E1E5EA] flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-[#0078D4] text-white flex items-center justify-center shrink-0">
            <MonitorCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#333333] leading-tight">
              Frente de Caixa
            </h1>
            <p className="text-xs text-[#707070]">
              Ponto de Venda · Controle Comercial
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-[#333333]">
              Acesso ao Terminal de Caixa
            </h2>
            <p className="text-sm text-[#707070] leading-relaxed">
              Entre com sua conta Google para acessar o catálogo de produtos, marcas e registrar vendas com armazenamento persistente em nuvem.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-md bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Conectando...' : 'Entrar com Google'}
          </button>

          <div className="pt-3 border-t border-[#E1E5EA] flex items-center gap-2 text-xs text-[#707070]">
            <ShieldCheck className="w-4 h-4 text-[#0078D4] shrink-0" />
            <span>Dados sincronizados com segurança por operador</span>
          </div>
        </div>
      </div>
    </div>
  );
}
