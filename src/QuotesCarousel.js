import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Slider from 'react-slick';
import 'slick-carousel/slick/slick.css'; // Importa il file CSS di slick-carousel
import 'slick-carousel/slick/slick-theme.css'; // Importa il file CSS del tema di slick-carousel
import './QuotesCarousel.css'; // Importa il file CSS personalizzato

const QuotesCarousel = ({ currentLang }) => {
  const [quotes, setQuotes] = useState([]);

  useEffect(() => {
  const fetchQuotes = async () => {
    try {
      const response = await axios.get(`https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${currentLang === 'en' ? 'quotes' : 'citazioni'}&lang=${currentLang}`);
      const page = response.data[0];
      const quotesHtml = page.content.rendered;
      const parser = new DOMParser();
      const doc = parser.parseFromString(quotesHtml, 'text/html');
      const blockquotes = Array.from(doc.getElementsByTagName('blockquote')).map(bq => bq.innerHTML);
      setQuotes(blockquotes);
    } catch (error) {
      console.error('Errore nel recupero delle citazioni:', error);
    }
  };
  fetchQuotes();
}, [currentLang]);


  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000
  };

  return (
    <div className="quotes-carousel">
      <h2>{currentLang === 'en' ? 'Famous Quotes' : 'Citazioni Celebri'}</h2>
      <Slider {...settings}>
        {quotes.map((quote, index) => (
          <div key={index} className="quote-slide">
            <blockquote dangerouslySetInnerHTML={{ __html: quote }} />
          </div>
        ))}
      </Slider>
    </div>
  );
};

export default QuotesCarousel;
