import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Field, Screen, ScreenHeader, Segmented, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { cleanUsername, USERNAME_RULE, usernameOk } from '@/lib/username';
import { useStore } from '@/store/store';
import type { Gender } from '@/store/types';

export default function EditProfile() {
  const { state, update } = useStore();
  const { profile } = state;
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [username, setUsername] = useState(profile.username ?? '');
  const [height, setHeight] = useState(profile.heightCm ? String(profile.heightCm) : '');
  const [gender, setGender] = useState<Gender>(profile.gender);

  const h = Number(height);
  const heightOk = height === '' || (h >= 100 && h <= 250);
  const emailOk = email === '' || /^\S+@\S+\.\S+$/.test(email);
  const userOk = username === '' || usernameOk(username);
  const valid = name.trim().length > 0 && heightOk && emailOk && userOk;

  const save = () => {
    update((s) => ({
      ...s,
      profile: {
        ...s.profile,
        name: name.trim(),
        username: username || undefined,
        email: email.trim(),
        heightCm: height === '' ? null : Math.round(h),
        gender,
        // Account type sets the colour theme.
        theme: gender === s.profile.gender ? s.profile.theme : gender === 'female' ? 'pink' : 'blue',
      },
    }));
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader title="Account Information" back />
      <View style={{ gap: Spacing.lg }}>
        <Field label="Name" icon="person-outline" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
        <Field
          label="Username"
          icon="at-outline"
          value={username}
          onChangeText={(t) => setUsername(cleanUsername(t))}
          placeholder="yourname"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {!userOk && <Txt variant="caption" color="danger">{USERNAME_RULE}.</Txt>}
        <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
        {!emailOk && <Txt variant="caption" color="danger">Enter a valid email.</Txt>}
        <Field label="Height" icon="resize-outline" value={height} onChangeText={setHeight} keyboardType="number-pad" suffix="cm" />
        {!heightOk && <Txt variant="caption" color="danger">Enter a height between 100 and 250 cm.</Txt>}
        <View>
          <Txt variant="label" color="secondary" style={{ marginBottom: Spacing.sm }}>Account</Txt>
          <Segmented
            value={gender}
            onChange={setGender}
            options={[
              { value: 'female', label: "Women's" },
              { value: 'male', label: "Men's" },
            ]}
          />
        </View>
      </View>
      <Button title="Save" onPress={save} disabled={!valid} style={{ marginTop: Spacing.xxl }} />
    </Screen>
  );
}
