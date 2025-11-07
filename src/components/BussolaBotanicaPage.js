// src/components/BussolaBotanicaPage.js
import React, { useEffect, useState } from 'react';

export default function BussolaBotanicaPage({ slug, lang }) {
  const [title, setTitle] = useState('');
  const [html, setHtml] = useState('');

  useEffect(() => {
    fetch(
      `https://francescor65.sg-host.com/wp-json/wp/v2/pages?slug=${slug}&lang=${lang}`
    )
      .then(res => res.json())
      .then(pages => {
        const page = pages?.[0];
        if (page) {
          setTitle(page.title?.rendered || '');
          setHtml(page.content?.rendered || '');
        }
      })
      .catch(console.error);
  }, [slug, lang]);

  return (
    <div className="bussola-botanica-container">
      {/* Dynamic page title */}
      <h1 className="bussola-botanica-title">{title}</h1>
      {/* Page content below title */}
      <div className="bussola-botanica-content" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

