# Automatic Logout Functionality

This project now includes comprehensive automatic logout functionality that handles token expiration and invalid tokens.

## Features

### 1. Automatic Token Validation
- **Periodic Checks**: Token validity is checked every 5 minutes
- **Local Expiration Check**: JWT tokens are validated locally before making API calls
- **Server Validation**: Additional verification with the backend server

### 2. Automatic Logout on Token Issues
- **401/403 Responses**: Automatically logout when receiving unauthorized/forbidden responses
- **Token Expiration**: Logout when JWT token expires
- **Invalid Tokens**: Logout when server reports token as invalid
- **Network Errors**: Handle network failures gracefully

### 3. User Experience Improvements
- **Warning Notifications**: Show warnings when token is about to expire (10 minutes before)
- **Automatic Redirects**: Redirect to login page when logged out
- **Expiration Messages**: Inform users when they're redirected due to token expiration

## Implementation Details

### Axios Interceptors
- **Request Interceptor**: Automatically adds auth token to all requests
- **Response Interceptor**: Catches 401/403 responses and triggers logout

### Token Validation
- **Local Check**: Uses JWT payload to check expiration locally
- **Server Check**: Verifies token validity with backend API
- **Buffer Time**: 5-minute buffer before actual expiration for smooth UX

### Components
- **TokenExpirationWarning**: Shows warnings about upcoming token expiration
- **Updated AuthContext**: Enhanced with automatic validation and logout
- **Updated ChatPage**: Includes token expiration warnings

## Configuration

### Token Check Intervals
- **Initial Load**: Token validated when app starts
- **Periodic Check**: Every 5 minutes while authenticated
- **Warning Threshold**: 10 minutes before expiration

### Redirect Behavior
- **Login Page**: Redirects to `/login?expired=true` when token expires
- **State Management**: Clears all authentication data
- **User Notification**: Shows appropriate messages about session expiration

## Usage

### For Developers
The automatic logout functionality is transparent to other components. Simply use the `useAuth` hook:

```jsx
import { useAuth } from '../contexts/AuthContext';

const { isAuthenticated, logout, getTokenExpirationInfo } = useAuth();
```

### For Users
- Users will see warnings when their session is about to expire
- Automatic logout happens seamlessly in the background
- Clear messaging about why they were logged out

## Security Benefits

1. **Prevents Unauthorized Access**: Invalid tokens are immediately cleared
2. **Automatic Cleanup**: No manual intervention required
3. **Consistent State**: All components stay in sync with authentication status
4. **User Awareness**: Users know when their session expires

## Error Handling

- **Network Failures**: Gracefully handles connection issues
- **Invalid Tokens**: Automatically clears and redirects
- **Server Errors**: Falls back to local validation when possible
- **User Feedback**: Clear error messages and warnings

## Testing

To test the automatic logout functionality:

1. **Token Expiration**: Wait for JWT token to expire
2. **Invalid Token**: Manually modify token in localStorage
3. **Server Response**: Trigger 401/403 responses from backend
4. **Network Issues**: Simulate network failures

The system should automatically logout and redirect to the login page in all scenarios.
