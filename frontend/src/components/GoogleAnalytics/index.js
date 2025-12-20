import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet';

// Habilita GA4 somente se configurado via ambiente (build-time)
const ga4Tag = process.env.REACT_APP_GA_ID;

const GoogleAnalytics = () => {
  const scriptSrc = ga4Tag ? `https://www.googletagmanager.com/gtag/js?id=${ga4Tag}` : null;

  useEffect(() => {
    // Se não houver ID configurado, não faz nada
    if (!ga4Tag) return;

    // Inicialização do GA4
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    gtag("js", new Date());

    gtag('config', ga4Tag, {
      'page_title': window.location.host
    });
  }, []);

  // Se não houver ID configurado, não renderiza nada
  if (!ga4Tag) return null;

  return (
    <Helmet>
      <script async src={scriptSrc}></script>
    </Helmet>
  );
};

export default GoogleAnalytics;
