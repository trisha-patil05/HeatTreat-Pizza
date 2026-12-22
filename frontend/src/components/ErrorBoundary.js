import { Component } from 'react';

// Koi bhi component crash kare to poora white screen ki jagah ye friendly page dikhta hai.
// Router/hooks use nahi karta, isliye index.js me sabse bahar bhi lag sakta hai.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Yahan baad me Sentry jaisa tool jod sakte ho
    console.error('UI crash:', error, info?.componentStack);
  }

  goHome = () => {
    window.location.assign(localStorage.getItem('token') ? '/home' : '/');
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const isDev = process.env.NODE_ENV !== 'production';

    return (
      <div className="notfound-page" role="alert">
        <div className="notfound-container">
          <div className="notfound-pizza">🍕</div>
          <h2 className="notfound-title">Oops! Kuch gadbad ho gayi</h2>
          <p className="notfound-sub">
            Pizza oven me thoda sa jal gaya 😅<br />
            Page reload karke dekho, ya Home par wapas jao.
          </p>

          <div className="notfound-btns">
            <button className="btn-primary" onClick={() => window.location.reload()}>🔄 Reload Page</button>
            <button className="btn-outline" onClick={this.goHome}>🏠 Go Home</button>
          </div>

          <button className="eb-retry" onClick={() => this.setState({ error: null })}>
            Dobara try karo (reload ke bina)
          </button>

          {isDev && (
            <pre className="eb-details">{String(error?.stack || error)}</pre>
          )}
        </div>
      </div>
    );
  }
}