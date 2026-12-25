# Python Müfredatının freeCodeCamp Python Programming Fundamentals ile Güncellenmesi

- **Tarih & Saat:** 2026-12-25 11:55
- **Talimat:** freeCodeCamp'in güncellediği `python-programming-fundamentals` Python müfredatını incele ve `happy-15x` müfredatını bu güncel listeyle yenile.

## Yapılan Değişiklikler
- [x] `prisma/curriculum-data.json` içindeki Python parkuru eski 90 adımlık `python-v9` listesinden freeCodeCamp'in güncel **Python Programming Fundamentals** müfredatına (9 grup, **68 adım**, `https://www.freecodecamp.org/learn/python-programming-fundamentals/#...`) güncellendi.
- [x] Yeni eklenen atölye, ders ve projeler (`Build a Python Photo Gallery`, `Working with Lists`, `Build a Concert Program Planner`, `Working with Tuples`, `Build a Version Checker`, `Build an Elevator Simulator`, `Understanding List Comprehensions and Lambda Functions`, `Build a Sensor Data Cleaner`, `Working with Dictionaries`, `Build a Contact Book`, `Working with Sets`, `Modules and Standard Library` modülü, `Copying Nested Collections`, `Optional Exam Prep Project: Build an Order Processor` vb.) sırasıyla eklendi; artık bu kursta yer almayan `Python Installation`, `Linear Data Structures`, `Recursion`, `Algorithms`, `Graphs and Trees` ve `Dynamic Programming` bölümleri kaldırıldı.
- [x] `prisma/seed.ts` içindeki Python parkur açıklaması güncellendi ve seed sırasında ilerlemesi bulunmayan eski `track_python` maddelerini güvenle temizleyen `deleteMany` (`progress: { none: {} }`) adımı eklendi.
- [x] `happy-15x` Supabase veritabanında hem `public` (`happy-15x`) hem de izole `gondwana` şeması atomik işlemle güncellendi; mevcut katılımcı ilerlemeleri korundu ve ilerlemesi olmayan eski `py_069`–`py_090` kayıtları temizlendi.

## Etkilenen / Eklenen Dosyalar
- `prisma/curriculum-data.json`
- `prisma/seed.ts`
- `changelog/2026-12-25_11-55_update-python-programming-fundamentals-curriculum.md`
