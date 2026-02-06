import { Component } from 'react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError() {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error to the console
    console.error('Error caught by boundary:', error, errorInfo);
    
    // Also log to the global error handlers
    window.dispatchEvent(new ErrorEvent('error', { error }));
    
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
  }

  handleReload = () => {
    // Clear local storage and reload to reset the app state
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {
      console.warn('Could not clear storage:', e);
    }
    window.location.href = '/';
  }

  render() {
    if (this.state.hasError) {
      // Render fallback UI
      return (
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100vh', 
          padding: '20px',
          textAlign: 'center',
          background: '#f8f9fa',
          fontFamily: 'system-ui, sans-serif'
        }}>
          <h2 style={{ color: '#dc3545' }}>Something went wrong</h2>
          <p>We're sorry, but something went wrong. This could be due to:</p>
          <ul style={{ textAlign: 'left', maxWidth: '500px' }}>
            <li>Network connectivity issues</li>
            <li>Server not responding</li>
            <li>Invalid authentication token</li>
            <li>Browser compatibility issues</li>
          </ul>
          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button 
              onClick={this.handleReload} 
              style={{
                padding: '10px 20px',
                background: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              Reload Application
            </button>
            <button 
              onClick={() => window.location.href = '/login'} 
              style={{
                padding: '10px 20px',
                background: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              Go to Login
            </button>
          </div>
          {/* Show technical details in development mode */}
          {import.meta.env.DEV && (
            <details style={{ 
              marginTop: '20px', 
              padding: '10px', 
              background: '#fff', 
              borderRadius: '4px',
              textAlign: 'left',
              maxWidth: '80%',
              border: '1px solid #dee2e6'
            }}>
              <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>Technical Details</summary>
              <pre style={{ 
                background: '#f8f9fa', 
                padding: '10px', 
                borderRadius: '4px',
                overflow: 'auto',
                maxHeight: '200px'
              }}>
                {this.state.error && this.state.error.toString()}
              </pre>
              <pre style={{ 
                background: '#f8f9fa', 
                padding: '10px', 
                borderRadius: '4px',
                overflow: 'auto',
                maxHeight: '200px'
              }}>
                {this.state.errorInfo && this.state.errorInfo.componentStack}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;