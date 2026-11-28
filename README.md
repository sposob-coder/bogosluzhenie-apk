# Богослужение сегодня — тест 38

Публичная сборка приложения «Богослужение сегодня» (тест 38).

## Открыть приложение (любая платформа)

**https://bogosluzhenie-segodnya.pages.dev/**

Работает в браузере на iPhone, Android и компьютере — установка не нужна.
Тексты богослужений подтягиваются с azbyka.ru через прокси на том же домене.

- **Инструкция для iPhone:** https://bogosluzhenie-segodnya.pages.dev/install.html
  затем Safari → «Поделиться» → «На экран “Домой”».
- Резервная ссылка (без текстов служб): https://sposob-coder.github.io/bogosluzhenie-apk/
- Подробности: [`IOS.md`](IOS.md) — Cloudflare Pages, тариф Free, без карты.

## Установка на Android

1. Скачайте [`bogosluzhenie-test38.apk`](https://github.com/sposob-coder/bogosluzhenie-apk/releases/latest/download/bogosluzhenie-test38.apk).
2. **Удалите прежнюю версию приложения** с телефона: сборка подписана отладочным ключом, поэтому обновление поверх старой версии невозможно.
3. Откройте APK и разрешите установку из неизвестных источников.

## Проверка файла

Контрольная сумма лежит рядом с APK в релизе (`bogosluzhenie-test38.apk.sha256`):

```bash
sha256sum -c bogosluzhenie-test38.apk.sha256
```

Ожидаемое значение:

```
94b58aaf9dfb4d7f1654d8245c8d6924f46ee18b53d79f9ab89a5ca8ded51bee
```
