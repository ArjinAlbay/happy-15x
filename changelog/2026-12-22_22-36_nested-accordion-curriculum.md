# İç İçe Ağaç Akordeon Müfredat Görünümü

- **Tarih & Saat:** 2026-12-22 22:36
- **Talimat:** Dersleri (Python & Computer Science) freeCodeCamp tarzı iç içe ağaç akordeon (Parkur → Modül/Bölüm → Alt başlıklar + renkli `Theory`/`Workshop`/`Lab`/`Review`/`Quiz`/`Exam` rozetleri + dikey kılavuz çizgisi + dairesel ilerleme göstergesi) yapısında tasarla.

## Yapılan Değişiklikler
- [x] `src/lib/curriculum-ui.ts` eklendi: `[Lecture]`→`Theory`, `[Workshop]`→`Workshop`, `[Lab]`→`Lab`, `[Review]`→`Review`, `[Quiz]`→`Quiz`, `[Exam]`→`Exam` ve `*`→`Opsiyonel` rozet ayrıştırıcı + gruplama yardımcıları.
- [x] `src/components/learning-checklist.tsx` ve `src/components/admin-curriculum.tsx` iç içe 3 seviyeli ağaç akordeon (dikey rehber çizgili, dairesel durum halkalı, sağa hizalı adım sayaçlı ve renkli çerçeveli rozetli) görünüme geçirildi.

## Etkilenen / Eklenen Dosyalar
- `src/lib/curriculum-ui.ts`
- `src/components/learning-checklist.tsx`
- `src/components/admin-curriculum.tsx`
- `changelog/2026-12-22_22-36_nested-accordion-curriculum.md`
