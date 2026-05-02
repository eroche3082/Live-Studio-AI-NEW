import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Clock } from 'lucide-react';

interface Automation24_7Props {
  userId: number;
  currentStreamId?: number;
}

export function Automation24_7(_props: Automation24_7Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          24/7 Automation
        </CardTitle>
        <CardDescription>
          Run continuous AI-driven streams without manual intervention.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Alert>
          <AlertTitle>Coming soon</AlertTitle>
          <AlertDescription>
            24/7 automated streaming requires a dedicated FFmpeg simulcast worker that
            is not yet provisioned in this environment. Use a manual stream from the
            Streaming panel for now.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}

export default Automation24_7;
