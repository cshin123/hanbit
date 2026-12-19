package com.hanbit.common;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import org.springframework.security.core.AuthenticationException;

import com.hanbit.ai.AiRefusedException;
import com.hanbit.auth.AuthService;
import com.hanbit.ai.AiUnavailableException;
import com.hanbit.progress.ProgressConflictException;

/**
 * Turns exceptions into consistent JSON errors (RFC 9457 "problem details": {@code {status, title, detail}}).
 * The client shows {@code detail} to the learner, so every message here is written for people.
 *
 * <p>Extending {@link ResponseEntityExceptionHandler} also gives Spring's own errors (malformed JSON, failed
 * {@code @Valid} checks, unsupported methods) the same format.
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

	/** 409: the progress document changed elsewhere. The body carries the server's copy as {@code current}. */
	@ExceptionHandler(ProgressConflictException.class)
	public ResponseEntity<ProblemDetail> conflict(ProgressConflictException e) {
		ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
		pd.setTitle("Progress conflict");
		pd.setProperty("current", e.getCurrent());
		return ResponseEntity.status(HttpStatus.CONFLICT).body(pd);
	}

	/** 401: wrong email or password. Deliberately doesn't say which. */
	@ExceptionHandler(AuthenticationException.class)
	public ProblemDetail badCredentials(AuthenticationException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Wrong email or password.");
	}

	/** 409: someone already has an account with that email. */
	@ExceptionHandler(AuthService.EmailTakenException.class)
	public ProblemDetail emailTaken(AuthService.EmailTakenException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
	}

	/** 429: too many failed sign-ins for this email. */
	@ExceptionHandler(AuthService.TooManyAttemptsException.class)
	public ProblemDetail tooMany(AuthService.TooManyAttemptsException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, e.getMessage());
	}

	/**
	 * 400 for a failed {@code @Valid} check: the first field's message becomes {@code detail}, so the client
	 * can show "Use a password of 8 to 128 characters." rather than "Invalid request content."
	 */
	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		FieldError first = ex.getBindingResult().getFieldError();
		if (first != null && first.getDefaultMessage() != null) ex.getBody().setDetail(first.getDefaultMessage());
		return super.handleMethodArgumentNotValid(ex, headers, status, request);
	}

	/** 400: the request was understood but its content is not acceptable. */
	@ExceptionHandler(IllegalArgumentException.class)
	public ProblemDetail badRequest(IllegalArgumentException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
	}

	/** 422: the model declined; rephrasing may help, retrying the same request will not. */
	@ExceptionHandler(AiRefusedException.class)
	public ProblemDetail refused(AiRefusedException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, e.getMessage());
	}

	/** 503: AI is off, unconfigured or failing; the rest of the app keeps working. */
	@ExceptionHandler(AiUnavailableException.class)
	public ProblemDetail unavailable(AiUnavailableException e) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
	}
}
