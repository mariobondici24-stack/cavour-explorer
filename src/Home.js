import React from 'react';
import { Link } from 'react-router-dom';
import './Home.css';

const tracks = [
  {
    title: 'Inno di Mameli',
    image: '/assets/images/inno-di-mameli.jpg',
    isLinked: true, // Collega a AppTest
  },
  { title: 'Brano 2', image: '/assets/images/brano2.jpg', isLinked: false },
  { title: 'Brano 3', image: '/assets/images/brano3.jpg', isLinked: false },
  { title: 'Brano 4', image: '/assets/images/brano4.jpg', isLinked: false },
  { title: 'Brano 5', image: '/assets/images/brano5.jpg', isLinked: false },
  { title: 'Brano 6', image: '/assets/images/brano6.jpg', isLinked: false },
  { title: 'Brano 7', image: '/assets/images/brano7.jpg', isLinked: false },
  { title: 'Brano 8', image: '/assets/images/brano8.jpg', isLinked: false },
  { title: 'Brano 9', image: '/assets/images/brano9.jpg', isLinked: false },
  { title: 'Brano 10', image: '/assets/images/brano10.jpg', isLinked: false },
];

const Home = () => {
  return (
    <div className="home-container">
      <h1>Seleziona un Brano</h1>
      <div className="track-grid">
        {tracks.map((track, index) => (
          <div className="track-item" key={index}>
            {track.isLinked ? (
              <Link to="/app-test">
                <img src={track.image} alt={track.title} className="track-image" />
                <h3>{track.title}</h3>
              </Link>
            ) : (
              <>
                <img src={track.image} alt={track.title} className="track-image" />
                <h3>{track.title}</h3>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;
