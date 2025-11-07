import React from 'react';
import { useAudio } from './AudioContext';

const Playlist = () => {
  const tracks = [
    {
      title: "G.Mameli: Inno nazionale",
      url: "https://francescor65.sg-host.com/wp-content/uploads/2024/05/INNO-DI-MAMELI.mp3"
    },
    {
      title: "G.Verdi: Va pensiero",
      url: "https://francescor65.sg-host.com/wp-content/uploads/2024/05/Giuseppe-Verdi-Nabucco-Va-pensiero-Riccardo-Muti.mp3"
    },
    {
      title: "L.Beethoven: Sinfonia 3",
      url: "https://francescor65.sg-host.com/wp-content/uploads/2024/05/Beethoven-Sinfonia-3.mp3"
    },
    {
      title: "G.Verdi: La Traviata I",
      url: "https://francescor65.sg-host.com/wp-content/uploads/2024/05/Verdi-La-Traviata-I.mp3"
    },
    {
      title: "G.Verdi: La Traviata III",
      url: "https://francescor65.sg-host.com/wp-content/uploads/2024/05/Verdi-Traviata-Part-3b.mp3"
    }
  ];

  const { registerAudio } = useAudio();

  return (
    <div className="playlist-container">
      <h2>Playlist</h2>
      {tracks.map((track, index) => (
        <div key={index} className="track">
          <h5>{track.title}</h5>
          <audio
            controls
            onPlay={(e) => registerAudio(e.target)}
          >
            <source src={track.url} type="audio/mp3" />
            Il tuo browser non supporta l'elemento audio.
          </audio>
        </div>
      ))}
    </div>
  );
};

export default Playlist;
