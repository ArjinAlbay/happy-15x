# Yönetici İçin Katılımcı Paneli Geçiş Butonu

- **Tarih & Saat:** 2026-12-22 22:16
- **Talimat:** Yalnızca `ADMIN` kullanıcısının görebileceği bir butonla katılımcı paneline geçiş ve admin paneline dönüş desteği ekle.

## Yapılan Değişiklikler
- [x] `src/app/(participant)/layout.tsx` içindeki admin'i `/admin`'e zorlayan yönlendirme kaldırıldı ve `viewMode="participant"` geçirildi.
- [x] `src/app/admin/layout.tsx` içine `viewMode="admin"` geçirildi.
- [x] `src/components/app-shell.tsx` içinde yalnızca `Role.ADMIN` için görünen **"Katılımcı Panelini Gör"** / **"Admin Paneline Dön"** geçiş butonu eklendi; normal katılımcılara bu buton hiç render edilmez ve `/admin/*` yetki kontrolü (`requireAdmin`) aynen korunur.

## Etkilenen / Eklenen Dosyalar
- `src/app/(participant)/layout.tsx`
- `src/app/admin/layout.tsx`
- `src/components/app-shell.tsx`
- `changelog/2026-12-22_22-16_admin-participant-view-switch.md`
