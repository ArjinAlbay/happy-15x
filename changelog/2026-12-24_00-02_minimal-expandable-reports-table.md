# Raporlar Ekranı Minimal Açılır Tablo Tasarımı

- **Tarih & Saat:** 2026-12-24 00:02
- **Talimat:** Raporlar bölümündeki büyük kartları daha minimal, tablo benzeri ve tıklayınca aşağı doğru açılan satır yapısına dönüştür.

## Yapılan Değişiklikler
- [x] **Minimal Tablo & Akordeon Satır Yapısı (`src/components/admin-reports.tsx`):**
  - Büyük açık kartlar yerine masaüstünde `Katılımcı | Rapor | Takım | Tarih | Durum` sütunlarına sahip sıkı, tek satırlık tablo görünümüne geçildi (mobilde temiz 2 satırlı kompakt satır).
  - Herhangi bir satıra tıklandığında rapor içeriği, tamamlanan konular, linkler, takıldığı yer notu ve inceleme/geri bildirim çubuğu hemen satırın altında aşağı doğru açılır.
  - Katılımcı adına tıklamak doğrudan `/admin/participants/[id]` sayfasını açar; satır tıklamasını tetiklemez.
  - `Kişiye göre grupla`, canlı arama, takım filtresi, bekleyen kuyruktan anında çıkma ve tek tık `Geri al` davranışı korundu.
- [x] **Doğrulama:** `pnpm typecheck`, `pnpm lint` ve `happy`/`gondwana` build kontrolleri hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `src/components/admin-reports.tsx`
- `changelog/2026-12-24_00-02_minimal-expandable-reports-table.md`
