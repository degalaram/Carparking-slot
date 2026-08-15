import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import Icon from '../../../components/AppIcon';
import { findRegisteredUser } from '../../../utils/authStorage';

const LoginForm = ({ onForgotPassword }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Demo account remains available for reviewers.
  const mockCredentials = {
    email: 'demo@parkslotpro.com',
    password: 'demo123'
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e?.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user starts typing
    if (errors?.[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData?.email?.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/?.test(formData?.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    if (!formData?.password) {
      newErrors.password = 'Password is required';
    } else if (formData?.password?.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors)?.length === 0;
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    
    if (!validateForm()) return;
    
    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      const registeredUser = findRegisteredUser(formData.email);
      const isDemoLogin =
        formData.email.trim().toLowerCase() === mockCredentials.email &&
        formData.password === mockCredentials.password;
      const isRegisteredUserLogin =
        registeredUser && registeredUser.password === formData.password;

      if (isDemoLogin || isRegisteredUserLogin) {
        const account = registeredUser || {
          fullName: 'Demo User',
          email: mockCredentials.email
        };

        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('userEmail', account.email);
        localStorage.setItem('userName', account.fullName);
        if (account.phone) localStorage.setItem('userPhone', account.phone);
        navigate('/home', { replace: true });
      } else {
        // Invalid credentials
        setErrors({
          email: 'Invalid email or password.',
          password: 'Invalid email or password.'
        });
      }
      setIsLoading(false);
    }, 200); // Reduced to 200ms for immediate response
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Email or Phone"
        type="email"
        name="email"
        value={formData?.email}
        onChange={handleInputChange}
        placeholder="Enter your email address"
        error={errors?.email}
        required
        className="mb-4"
      />
      <div className="relative">
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          value={formData?.password}
          onChange={handleInputChange}
          placeholder="Enter your password"
          error={errors?.password}
          required
          autoComplete="current-password"
          className="mb-4"
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-9 text-muted-foreground hover:text-foreground transition-micro"
        >
          <Icon name={showPassword ? 'EyeOff' : 'Eye'} size={20} />
        </button>
      </div>
      <div className="flex items-center justify-between">
        <Checkbox
          label="Remember me"
          name="rememberMe"
          checked={formData?.rememberMe}
          onChange={handleInputChange}
        />
        
        <button
          type="button"
          onClick={onForgotPassword}
          className="text-sm text-primary hover:text-primary/80 transition-micro"
        >
          Forgot password?
        </button>
      </div>
      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isLoading}
        className="mt-6"
      >
        Sign In
      </Button>
      {/* Demo credentials hint */}
      <div className="mt-4 p-3 bg-muted rounded-lg">
        <p className="text-xs text-muted-foreground text-center">
          Demo credentials: demo@parkslotpro.com / demo123
        </p>
        <p className="text-xs text-muted-foreground text-center mt-2">
          Registered users can sign in with the password they created.
        </p>
      </div>
    </form>
  );
};

export default LoginForm;
