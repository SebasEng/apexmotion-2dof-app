// Lado WEB. Si algo de la escena falla, muestra el respaldo y avisa al lado nativo (nunca queda en blanco).
import { Component, type ReactNode } from 'react';

type Props = { respaldo: ReactNode; onError?: (mensaje: string) => void; children: ReactNode };

export class LimiteDeError extends Component<Props, { fallo: boolean }> {
  state = { fallo: false };
  static getDerivedStateFromError() {
    return { fallo: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError?.(error instanceof Error ? error.message : String(error));
  }
  render() {
    return this.state.fallo ? this.props.respaldo : this.props.children;
  }
}
