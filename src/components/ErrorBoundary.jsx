import { Component } from 'react'

/**
 * Top-level React ErrorBoundary providing a calm, accessible recovery screen
 * without clearing saved household or conversation data in localStorage.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('[AirWise UI] Unexpected render error:', error?.name || 'Error', error?.message || '')
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const isHi = typeof document !== 'undefined'
      && document.documentElement.lang === 'hi'

    return (
      <main
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          background: 'var(--bg-main, #f5f6f3)',
          color: 'var(--ink, #17232d)',
        }}
      >
        <section
          style={{
            width: 'min(480px, 100%)',
            padding: '24px',
            borderRadius: '16px',
            border: '1px solid var(--line, #e2e8e5)',
            background: 'var(--bg-card, #fdfefd)',
            boxShadow: 'var(--shadow-card, 0 2px 10px rgba(31,52,46,.05))',
          }}
        >
          <p
            style={{
              margin: '0 0 6px',
              fontSize: '12px',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--green, #267d68)',
            }}
          >
            AirWise AI
          </p>
          <h1 style={{ margin: '0 0 10px', fontSize: '20px', lineHeight: 1.3 }}>
            {isHi ? 'कुछ अनपेक्षित त्रुटि हुई' : 'Something went wrong displaying the dashboard'}
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: '14px', lineHeight: 1.55, color: 'var(--ink-secondary, #4e5f59)' }}>
            {isHi
              ? 'आपके सहेजे गए परिवार और चैट डेटा सुरक्षित हैं। कृपया डैशबोर्ड फिर से लोड करें।'
              : 'Your saved household profiles and preferences are still safe in this browser. Reload the page or retry the view to continue.'}
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                height: '40px',
                padding: '0 16px',
                border: 0,
                borderRadius: '10px',
                background: 'var(--green, #267d68)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
              }}
            >
              {isHi ? 'पेज फिर से लोड करें' : 'Reload AirWise AI'}
            </button>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              style={{
                height: '40px',
                padding: '0 14px',
                border: '1px solid var(--line, #e2e8e5)',
                borderRadius: '10px',
                background: 'var(--bg-subtle, #f7f9f7)',
                color: 'var(--ink, #17232d)',
                fontWeight: 650,
                fontSize: '13.5px',
                cursor: 'pointer',
              }}
            >
              {isHi ? 'दृश्य पुनः प्रयास करें' : 'Try recovering view'}
            </button>
          </div>
        </section>
      </main>
    )
  }
}
