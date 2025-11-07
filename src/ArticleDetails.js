// ArticleDetails.js
import React from 'react';

const ArticleDetails = ({ article, imageUrls, onClose }) => (
  <div>
    <h2>{article.title.rendered}</h2>
    {imageUrls[article.id] && (
      <img src={imageUrls[article.id]} alt={article.title.rendered} />
    )}
    <div dangerouslySetInnerHTML={{ __html: article.content.rendered }} />
    <button onClick={onClose}>Torna alla lista</button>
  </div>
);

export default ArticleDetails;
