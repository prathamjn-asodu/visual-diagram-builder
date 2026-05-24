import React, { useState } from 'react';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from './firebase';
import './SignUp.css';

interface FormState {
  displayName: string;
  role: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FormErrors {
  displayName?: string;
  role?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const SignUp: React.FC = () => {
  const [form, setForm] = useState<FormState>({
    displayName: '',
    role: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [firebaseError, setFirebaseError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const validate = (): FormErrors => {
    const errs: FormErrors = {};
    if (!form.displayName.trim()) errs.displayName = 'Name is required.';
    if (!form.role.trim()) {
      errs.role = 'Role is required.';
    } else if (!['editor', 'viewer'].includes(form.role.trim().toLowerCase())) {
      errs.role = 'Role must be Editor or Viewer.';
    }
    if (!form.email.trim()) {
      errs.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Enter a valid email address.';
    }
    if (!form.password) {
      errs.password = 'Password is required.';
    } else if (form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }
    if (!form.confirmPassword) {
      errs.confirmPassword = 'Please confirm your password.';
    } else if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    return errs;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: undefined }));
    setFirebaseError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setLoading(true);
    setFirebaseError('');
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, form.email, form.password);
      await updateProfile(userCredential.user, { displayName: form.displayName });
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        displayName: form.displayName,
        email: form.email,
        role: form.role.trim().toLowerCase(),
        createdAt: new Date().toISOString(),
      });
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      const messages: Record<string, string> = {
        'auth/email-already-in-use': 'This email is already registered.',
        'auth/invalid-email': 'Invalid email address.',
        'auth/weak-password': 'Password is too weak.',
      };
      setFirebaseError(messages[err.code] ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-wrapper">
      <div className="signup-card">
        <h1 className="signup-title">Create Account</h1>
        <p className="signup-subtitle">Sign up to get started</p>

        {firebaseError && <div className="signup-error-banner">{firebaseError}</div>}

        <form onSubmit={handleSubmit} noValidate className="signup-form">
          <div className="signup-field">
            <label className="signup-label" htmlFor="displayName">Full Name</label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              placeholder="Jane Doe"
              value={form.displayName}
              onChange={handleChange}
              className={`signup-input${errors.displayName ? ' signup-input--error' : ''}`}
              autoComplete="name"
            />
            {errors.displayName && <span className="signup-field-error">{errors.displayName}</span>}
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="role">Role</label>
            <input
              id="role"
              name="role"
              type="text"
              placeholder="e.g. editor, viewer"
              value={form.role}
              onChange={handleChange}
              className={`signup-input${errors.role ? ' signup-input--error' : ''}`}
              autoComplete="organization-title"
            />
            {errors.role && <span className="signup-field-error">{errors.role}</span>}
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="jane@example.com"
              value={form.email}
              onChange={handleChange}
              className={`signup-input${errors.email ? ' signup-input--error' : ''}`}
              autoComplete="email"
            />
            {errors.email && <span className="signup-field-error">{errors.email}</span>}
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Min. 6 characters"
              value={form.password}
              onChange={handleChange}
              className={`signup-input${errors.password ? ' signup-input--error' : ''}`}
              autoComplete="new-password"
            />
            {errors.password && <span className="signup-field-error">{errors.password}</span>}
          </div>

          <div className="signup-field">
            <label className="signup-label" htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange}
              className={`signup-input${errors.confirmPassword ? ' signup-input--error' : ''}`}
              autoComplete="new-password"
            />
            {errors.confirmPassword && <span className="signup-field-error">{errors.confirmPassword}</span>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`signup-button${loading ? ' signup-button--disabled' : ''}`}
          >
            {loading ? 'Creating Account…' : 'Sign Up'}
          </button>
        </form>

        <p className="signup-login-prompt">
          Already have an account?{' '}
          <Link to="/login" className="signup-login-link">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default SignUp;
