import { useEffect } from 'react';
import { audio } from './audio/audio';
import { Toasts } from './components/ui';
import { isModeId } from './config/modes';
import { notify, setSaveFailedMessage, startupRecovered, useAppData } from './data/store';
import { translate } from './i18n';
import { navigate, useRoute } from './router';
import { GameScreen } from './screens/game/GameScreen';
import { HowToScreen } from './screens/howto/HowToScreen';
import { MainScreen } from './screens/main/MainScreen';
import { ModeScreen } from './screens/modes/ModeScreen';
import { RankScreen } from './screens/ranks/RankScreen';
import { ResultsScreen } from './screens/results/ResultsScreen';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { UserScreen } from './screens/user/UserScreen';

function Redirect({ to }: { to: string }) {
  useEffect(() => navigate(to, { replace: true }), [to]);
  return null;
}

export function App() {
  const route = useRoute();
  const data = useAppData();
  const { lang, sound, music } = data.settings;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.title = translate(lang, 'app.title');
    setSaveFailedMessage(translate(lang, 'common.saveFailed'));
  }, [lang]);

  useEffect(() => {
    audio.soundOn = sound;
    audio.musicOn = music;
    if (!music) audio.stopMusic();
  }, [sound, music]);

  useEffect(() => {
    if (startupRecovered) notify(translate(lang, 'common.dataRecovered'), { kind: 'error', icon: '⚠️', ms: 6000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = data.users.find((u) => u.id === data.lastSelectedUserId);
  let screen;
  switch (route.name) {
    case 'main':
      screen = <MainScreen />;
      break;
    case 'userNew':
      screen = <UserScreen key="new" mode="create" />;
      break;
    case 'userEdit':
      screen = <UserScreen key={`e-${route.id}`} mode="edit" userId={route.id} />;
      break;
    case 'userView':
      screen = <UserScreen key={`v-${route.id}`} mode="view" userId={route.id} />;
      break;
    case 'ranks':
      screen = <RankScreen initialTab={route.tab} />;
      break;
    case 'modes':
      screen = selected ? <ModeScreen userId={selected.id} /> : <Redirect to="/" />;
      break;
    case 'play':
      screen =
        selected && isModeId(route.mode) ? (
          <GameScreen key={route.mode} modeId={route.mode} userId={selected.id} />
        ) : (
          <Redirect to="/" />
        );
      break;
    case 'results':
      screen = <ResultsScreen />;
      break;
    case 'settings':
      screen = <SettingsScreen />;
      break;
    case 'howto':
      screen = <HowToScreen next={route.next} />;
      break;
  }

  return (
    <>
      {screen}
      <Toasts />
    </>
  );
}
