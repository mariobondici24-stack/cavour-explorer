import React, { useState, useEffect } from 'react';
import axios from 'axios';

function WordPressPost(props) {
  const [post, setPost] = useState(null);

  useEffect(() => {
    axios.get('https://mysite.local/wp-json/wp/v2/posts/1')
      .then(response => {
        setPost(response.data);
      });
  }, [props.id]);

  if (!post) return <div>Caricamento...</div>;

  return (
    <div>
      <h1>{post.title.rendered}</h1>
      <div dangerouslySetInnerHTML={{ __html: post.content.rendered }} />
    </div>
  );
}


export default WordPressPost;