package com.example.tendermanagementapp;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.util.AttributeSet;
import android.view.View;

public class SimpleLineChart extends View {
    private Paint paint = new Paint();
    // Dummy data: Mon, Tue, Wed, Thu, Fri, Sat, Sun
    private float[] dataPoints = {2, 5, 3, 8, 6, 4, 7}; 

    public SimpleLineChart(Context context, AttributeSet attrs) {
        super(context, attrs);
        paint.setStrokeWidth(8f);
        paint.setColor(Color.parseColor("#2979FF")); // Blue Line
        paint.setAntiAlias(true);
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float width = getWidth();
        float height = getHeight();
        float xStep = width / (dataPoints.length - 1);
        float maxVal = 10; // Max Y value

        for (int i = 0; i < dataPoints.length - 1; i++) {
            float startX = i * xStep;
            float startY = height - (dataPoints[i] / maxVal * height);
            float endX = (i + 1) * xStep;
            float endY = height - (dataPoints[i + 1] / maxVal * height);
            canvas.drawLine(startX, startY, endX, endY, paint);
            // Draw dots
            canvas.drawCircle(startX, startY, 10f, paint);
        }
        // Draw last dot
        canvas.drawCircle(width, height - (dataPoints[dataPoints.length-1] / maxVal * height), 10f, paint);
    }
}