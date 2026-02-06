
import { useTheme } from '../../context/ThemeContext';
import { Button } from './index';

export default function ThemeToggle({ variant = 'ghost' }) {
    const { theme, toggleTheme } = useTheme();

    return (
        <Button
            variant={variant}
            onClick={toggleTheme}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            style={{ padding: '8px' }}
        >
            {theme === 'light' ? '🌙' : '☀️'}
        </Button>
    );
}
