package com.example.paintingservice.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.BindException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<String> messages = ex.getBindingResult().getFieldErrors().stream()
                .map(fieldError -> String.format("%s: %s", fieldError.getField(), fieldError.getDefaultMessage()))
                .collect(Collectors.toList());
        return ResponseEntity.status(status).body(new ApiError(
                LocalDateTime.now(), status.value(), "Validation Failed", messages,
                request.getDescription(false).replace("uri=", "")));
    }

    protected ResponseEntity<Object> handleBindException(BindException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<String> messages = ex.getBindingResult().getFieldErrors().stream()
                .map(fieldError -> String.format("%s: %s", fieldError.getField(), fieldError.getDefaultMessage()))
                .collect(Collectors.toList());
        return ResponseEntity.status(status).body(new ApiError(
                LocalDateTime.now(), status.value(), "Validation Failed", messages,
                request.getDescription(false).replace("uri=", "")));
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String detail = (ex != null && ex.getMessage() != null) ? ex.getMessage() : "Malformed JSON request";
        return ResponseEntity.status(status).body(new ApiError(
                LocalDateTime.now(), status.value(), "Malformed JSON request",
                List.of(detail), request.getDescription(false).replace("uri=", "")));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiError> handleConstraintViolation(ConstraintViolationException ex, HttpServletRequest request) {
        List<String> messages = ex.getConstraintViolations().stream()
                .map(violation -> String.format("%s: %s", violation.getPropertyPath(), violation.getMessage()))
                .collect(Collectors.toList());
        return ResponseEntity.badRequest().body(new ApiError(
                LocalDateTime.now(), HttpStatus.BAD_REQUEST.value(), "Validation Failed",
                messages, request.getRequestURI()));
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<ApiError> handleAccessDenied(org.springframework.security.access.AccessDeniedException ex, HttpServletRequest request) {
        log.warn("Access Denied at {}: {}", request.getRequestURI(), ex.getMessage());
        String detail = (ex != null && ex.getMessage() != null && !ex.getMessage().isBlank())
                ? ex.getMessage()
                : "Bạn không có quyền thực hiện thao tác này";
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ApiError(
                LocalDateTime.now(), HttpStatus.FORBIDDEN.value(), "Forbidden",
                List.of(detail), request.getRequestURI()));
    }

    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(
            org.springframework.web.multipart.MaxUploadSizeExceededException ex,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        log.warn("Max upload size exceeded: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(new ApiError(
                LocalDateTime.now(), HttpStatus.PAYLOAD_TOO_LARGE.value(), "Payload Too Large",
                List.of("Dung lượng file hoặc ảnh tải lên vượt quá giới hạn cho phép (tối đa 50MB/ảnh). Vui lòng nén hoặc giảm bớt ảnh!"),
                request.getDescription(false).replace("uri=", "")));
    }

    @ExceptionHandler({
            BadRequestException.class,
            IllegalArgumentException.class,
            IllegalStateException.class,
            RuntimeException.class
    })
    public ResponseEntity<ApiError> handleBadRequestExceptions(Exception ex, HttpServletRequest request) {
        log.warn("Business Exception at {}: {}", request.getRequestURI(), ex.getMessage());
        String detail = (ex != null && ex.getMessage() != null && !ex.getMessage().isBlank())
                ? ex.getMessage()
                : (ex != null ? ex.getClass().getSimpleName() : "Bad Request");
        return ResponseEntity.badRequest().body(new ApiError(
                LocalDateTime.now(), HttpStatus.BAD_REQUEST.value(),
                "Bad Request", List.of(detail), request.getRequestURI()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleAllExceptions(Exception ex, HttpServletRequest request) {
        log.error("Unhandled Exception at {}: ", request.getRequestURI(), ex);
        String detail = (ex != null && ex.getMessage() != null && !ex.getMessage().isBlank())
                ? ex.getMessage()
                : (ex != null ? ex.getClass().getSimpleName() : "Internal Server Error");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new ApiError(
                LocalDateTime.now(), HttpStatus.INTERNAL_SERVER_ERROR.value(),
                "Internal Server Error", List.of(detail), request.getRequestURI()));
    }
}
