import React from 'react'
import { ShieldAlert } from 'lucide-react'
import type { Lang } from '../lib/ai'

const TEXT = {
  en: 'Study and revision only — not medical advice, diagnosis or treatment. Do not enter patient or personal data.',
  ar: 'للمراجعة والدراسة فقط — ليست نصيحة طبية ولا تشخيصًا ولا قرارًا علاجيًا. لا تُدخل بيانات مرضى أو معلومات شخصية.',
}

/**
 * Fixed safety line shown with the tutor in both the in-question panel and the
 * full tutor page. It is deliberately always visible, not a one-time popup.
 */
export function StudyOnlyNotice({ lang }: { lang: Lang }) {
  const rtl = lang === 'ar'
  return (
    <div
      className="flex items-start gap-2 border-t border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold leading-5 text-amber-800 dark:border-amber-700/40 dark:bg-amber-900/20 dark:text-amber-200"
      dir={rtl ? 'rtl' : 'ltr'}
      role="note"
    >
      <ShieldAlert size={13} className="mt-0.5 shrink-0" />
      <div className="space-y-0.5">
        {(lang === 'mix' ? (['ar', 'en'] as const) : [rtl ? 'ar' : 'en']).map(k => (
          <p key={k} dir={k === 'ar' ? 'rtl' : 'ltr'}>{TEXT[k]}</p>
        ))}
      </div>
    </div>
  )
}
