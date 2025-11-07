import React from 'react';
import AdvancedPlayer from './AdvancedPlayer';

const AppTest = () => {
  // Dati manuali per il test
  const track = {
    title: "G.Mameli: Inno nazionale",
    url: "https://francescor65.sg-host.com/wp-content/uploads/2024/05/INNO-DI-MAMELI.mp3",
    lyrics: "/assets/lyrics/inno-di-mameli.lrc", // Percorso locale
  };

  return (
    <div>
      <h1>Test AdvancedPlayer</h1>
      <AdvancedPlayer track={track} />
    </div>
  );
};

export default AppTest;
