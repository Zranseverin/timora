import { useState } from 'react'
import logo from '../assets/Tomora.png'

const field = 'mt-2 h-12 w-full rounded-md border border-slate-300 bg-[#eaf2ff] px-4 text-base text-slate-950 focus:outline-2 focus:outline-[#2007ac]'
export function AuthCard({ title, description, background, children, wide = false }) {
  return (
    <main className={`isolate flex min-h-dvh flex-col bg-white sm:bg-[#f3f5fc] text-sm text-slate-700 sm:p-6 ${background ? 'px-3 py-5 [&>section]:rounded-xl [&>section]:shadow-2xl' : ''}`}>
      {background && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-950">
          <img src={background} alt="" className="size-full scale-105 object-cover opacity-80 blur-[3px]" />
        </div>
      )}
      <section className={`m-auto w-full min-w-0 ${wide ? 'max-w-7xl' : 'max-w-md'} bg-white px-5 py-6 wrap-anywhere min-[375px]:px-8 sm:rounded-xl sm:px-10 sm:py-9 sm:shadow-xl sm:shadow-indigo-950/10 [@media(max-height:800px)]:py-5`}>
        <header>
          {/* Le fichier carré contient de larges marges autour du logo. */}
          <div className="relative mx-auto aspect-[152/48] w-30 max-w-full overflow-hidden sm:w-38">
            <img src={logo} alt="" className="absolute -top-[293.75%] -left-[81.58%] w-[263.16%] max-w-none" />
          </div>
          <p className="text-center font-serif text-2xl sm:text-3xl font-bold tracking-wide text-[#1900ad]">TIMORA</p>
          <h1 className="mt-4 text-center text-xl sm:text-[23px] font-semibold tracking-tight text-[#160983]">
            {title}
          </h1>
          <p className="mt-3 leading-5 sm:leading-6 text-slate-600">{description}</p>
        </header>

        {children}

        <footer className="mt-5 text-center sm:mt-7 leading-6 text-slate-600">
          <p>Besoin d’un accès ou d’aide ?</p>
          <p className="text-[#2107ae]">Contactez votre administrateur.</p>
          <p className="mt-5 text-xs sm:mt-7">© {new Date().getFullYear()} TIMORA. Tous droits réservés.</p>
        </footer>
      </section>
    </main>
  )
}

export function EmailField() {
  return (
    <>
      <label htmlFor="email" className="font-medium">
        Adresse email <span aria-hidden="true" className="text-red-600">*</span>
      </label>
      <input id="email" type="email" autoComplete="username" required className={field} />
    </>
  )
}

export function PasswordField({ id, label, autoComplete = 'new-password', ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <label htmlFor={id} className="mt-5 block font-medium">
        {label} <span aria-hidden="true" className="text-red-600">*</span>
      </label>
      <div className="relative">
        <input id={id} type={visible ? 'text' : 'password'} autoComplete={autoComplete} {...props} required className={field + ' pr-12'} />
        <button type="button" onClick={() => setVisible(!visible)}
          aria-label={(visible ? 'Masquer ' : 'Afficher ') + label.toLowerCase()}
          className="absolute right-0 bottom-0 grid size-12 cursor-pointer place-items-center text-slate-500 hover:text-indigo-800">
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3L21 21" />}
          </svg>
        </button>
      </div>
    </>
  )
}

export function SubmitButton({ children, disabled = false }) {
  return (
    <button type="submit" disabled={disabled} className="disabled:opacity-60 disabled:cursor-wait mt-4 flex min-h-12 w-full px-3 py-2 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2005ad] font-semibold text-white transition-colors hover:bg-indigo-900">
      {children}
      <svg className="shrink-0" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 12H20M13 5L20 12L13 19" />
      </svg>
    </button>
  )
}

export function BackToLogin() {
  return (
    <a href="/login" className="mt-4 flex min-h-11 items-center justify-center text-[#2107ae] hover:underline">
      Retour à la connexion
    </a>
  )
}
