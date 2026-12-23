# Yönetici Raporlar ve Takımlar Ekranları UI/UX İyileştirmesi (happy-15x & Gondwana)

- **Tarih & Saat:** 2026-12-23 23:33
- **Talimat:** Yönetici Raporlar ve Takımlar sayfalarının okunabilirliğini ve kullanılabilirliğini hem `happy-15x` hem `Gondwana` profilleri için iyileştir; incelendi olarak işaretlenen raporların aktif kuyruktan çıkmasını ve incelendi durumunu net yansıtmasını sağla; Takımlar ekranını çok sayıda takıma ölçeklenecek ve üyelere tıklanabilecek şekilde yeniden tasarla.

## Yapılan Değişiklikler
- [x] **Rapor İnceleme Kuyruğu (`/admin/reports`):**
  - Varsayılan sekme bekleyen raporlar (`SUBMITTED`) olacak şekilde düzenlendi; bir rapor `İncelendi işaretle` ile onaylandığında anında yerel durum güncellenerek bekleyen kuyruğundan çıkar ve tek tıkla `Geri al` bildirimi gösterilir.
  - İncelenen raporlar artık tekrar `İncelendi olarak kaydet` butonu göstermez; bunun yerine yeşil onay durumu, inceleme zamanı, kaydedilen yönetici notu, `Notu düzenle` ve `Tekrar incelemeye al` kontrolleriyle görünür.
  - Başlık, içerik, katılımcı ve takım bazlı canlı arama, takım filtresi ve **Kişiye göre grupla** görünümü eklendi.
  - Katılımcı avatarı/adı tıklanabilir yapılarak `/admin/participants/[id]` sayfasına bağlandı; tamamlanan eğitim konuları ve rahat okuma tipografisi (`MarkdownView` `size="base"`, `15px`, `max-w-[68ch]`) eklendi.
- [x] **Ölçeklenebilir Takımlar Dizini (`/admin/teams`):**
  - `Yeni Takım & Proje Ekle` formu açılır/kapanır panel haline getirildi (ilk açılışta takımlar doğrudan öne çıkar).
  - Takım, proje veya üye adına/`@handle` bilgisine göre canlı arama, hızlı filtreler, doğal sayısal sıralama (`Takım 1, 2, ... 10`) ve 2 sütunlu duyarlı kart ızgarası eklendi.
  - Takım üyeleri büyük ve okunaklı isim (`15px`), avatar/baş harf rozeti, `@handle` ve rapor sayısıyla tam tıklanabilir kartlar haline getirilip `/admin/participants/[id]` detay sayfasına bağlandı.
  - Kart içi dağınık demo URL girişleri kaldırılarak tüm takım bilgilerini (ad, proje, açıklama, demo URL ve `happy` profilinde GitHub reposu) düzenleyen satır içi `Düzenle` paneli ve güvenli silme onayı eklendi; GitHub hareketleri yalnızca `happy` profilinde ve açılır panelde gösterilir (`Gondwana` izolasyonu korundu).
- [x] **Katılımcı Detay Bağlantısı (`/admin/participants/[id]`):** Takım bilgisi `/admin/teams` sayfasına bağlantı olacak şekilde güncellendi ve rapor gövdesi okunaklı `size="base"` tipografisine alındı.
- [x] **Doğrulama:** `pnpm typecheck`, `pnpm lint`, `APP_PROFILE=happy pnpm build` ve `APP_PROFILE=gondwana pnpm build` hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `src/components/markdown-view.tsx`
- `src/app/admin/reports/page.tsx`
- `src/components/admin-reports.tsx`
- `src/app/admin/teams/page.tsx`
- `src/components/admin-teams.tsx`
- `src/app/admin/participants/[id]/page.tsx`
- `changelog/2026-12-23_23-33_reports-and-teams-ui-ux-overhaul.md`
