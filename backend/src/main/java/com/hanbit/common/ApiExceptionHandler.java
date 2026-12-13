package com.hanbit.common;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import com.hanbit.ai.AiRefusedException;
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
