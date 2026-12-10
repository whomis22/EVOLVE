# EVOLVE

See what you can become. A social fitness app built around a glowing, dotted 3D figure of your body.

Built with Expo (SDK 58), Expo Router, React Native Skia and Reanimated.

## Run it

```bash
npm install
npx expo start
```

- **Web:** press `w`. Everything works except the camera, which needs a phone.
- **Phone:** the live dotted camera, haptics and (later) Apple Health need a development build:
  `npx expo run:ios` on a Mac, or `npx eas-cli@latest build --profile development`.

## What's in the app

| Area | Where |
| --- | --- |
| Setup (welcome, account, profile & theme, measurements, body scan, current body, goal, dream body, training days, recommendations) | `src/app/onboarding/`, `src/app/scan.tsx` |
| Home, Workouts, Health, Profile tabs | `src/app/(tabs)/` |
| Settings, Analytics, workout session, celebration, plan editor, exercise and program details, theme, subscription | `src/app/*.tsx` and folders |
| Dotted 3D body (particle model, drag to rotate, muscle highlight) | `src/lib/body-model.ts`, `src/components/dotted-body.tsx` |
| Live dotted camera (halftone shader over camera frames) | `src/components/dotted-camera.tsx` |
| Data saved on the device | `src/store/` |
| Exercise library, programs and workout recommendations | `src/data/` |

## Themes

Women's accounts are pink, men's are blue (`src/constants/theme.ts`). The account type sets the default and it can be changed in Settings > Theme.

## Not done yet

- Online accounts (Sign in with Apple and email), so data currently lives on the device only.
- Apple Health sync. Health shows only what the user enters, labelled "Manual".
- Payments (RevenueCat). The subscription screen does not charge.
- Exercise photos and demo videos. Add licensed video URLs in `src/data/exercise-videos.ts`.
- Notifications for workout reminders (the setting is saved, nothing is scheduled yet).
