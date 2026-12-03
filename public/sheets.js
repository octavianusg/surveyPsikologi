window.cpqCollector = {
  enabled: true,
  async send(id, answers, profile, consent) {
    const response = await fetch('/api/submit', {
      method: 'POST',
      keepalive: true,
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({id, answers, profile, consent, version:'CPQ-ID-1'})
    });
    if (!response.ok || (await response.json()).saved !== true) {
      throw new Error('Pengiriman belum terkonfirmasi.');
    }
  }
};





